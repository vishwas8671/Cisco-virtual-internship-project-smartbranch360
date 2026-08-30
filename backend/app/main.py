import os
import yaml
import json
from datetime import datetime
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, HTMLResponse
from sqlalchemy.orm import Session
from typing import List, Dict, Any

from .database import init_db, get_db, NetworkConfig, SystemState, ValidationHistory, TroubleshootingLog
from .schemas import (
    DeviceSummary, VlanSummary, SecurityRuleSummary, CheckResult,
    ValidationRunResponse, FaultScenario, LogEntry, SystemStatusSummary, ConfigUpdateRequest
)
from .validators.assurance_engine import run_assurance_validation
from .services.fault_service import FaultManager
from .services.report_service import ReportManager

app = FastAPI(title="SmartBranch 360 Network Assurance API")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize database tables and seed configurations on start
@app.on_event("startup")
def startup_event():
    init_db()

# Load Requirements YAML helper
def load_requirements_yaml() -> str:
    yaml_path = os.path.join(os.path.dirname(__file__), "data", "smartbranch360.yaml")
    with open(yaml_path, "r") as f:
        return f.read()

# API Endpoints
@app.get("/api/requirements", response_model=Dict[str, Any])
def get_requirements():
    try:
        content = load_requirements_yaml()
        return yaml.safe_load(content)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to load requirements: {str(e)}")

@app.get("/api/devices", response_model=List[DeviceSummary])
def get_devices(db: Session = Depends(get_db)):
    # Standard baseline devices
    reqs = yaml.safe_load(load_requirements_yaml())
    devices_req = reqs.get("devices", [])
    
    # Check if we have active fault affecting specific devices
    active_fault_id = int(db.query(SystemState).filter(SystemState.key == "active_fault").first().value)
    
    result = []
    for d in devices_req:
        status = "Online"
        # Optional: represent fault effects on device status
        # Example: if trunk is down, endpoints connected to SW2 might be offline, 
        # but let's keep core devices Online and endpoints status affected in client.
        result.append(DeviceSummary(
            id=d["id"],
            name=d["name"],
            type=d["type"],
            ip=d["ip"],
            status=status
        ))
    return result

@app.get("/api/devices/{device_id}/config", response_model=Dict[str, str])
def get_device_config(device_id: str, db: Session = Depends(get_db)):
    cfg = db.query(NetworkConfig).filter(NetworkConfig.device_id == device_id).first()
    if not cfg:
        raise HTTPException(status_code=404, detail="Device configuration not found")
    return {"device_id": cfg.device_id, "device_name": cfg.device_name, "config_content": cfg.config_content}

@app.put("/api/devices/{device_id}/config")
def update_device_config(device_id: str, payload: ConfigUpdateRequest, db: Session = Depends(get_db)):
    cfg = db.query(NetworkConfig).filter(NetworkConfig.device_id == device_id).first()
    if not cfg:
        raise HTTPException(status_code=404, detail="Device configuration not found")
    cfg.config_content = payload.config_content
    db.commit()
    return {"message": "Configuration updated successfully"}

@app.get("/api/vlans", response_model=List[VlanSummary])
def get_vlans(db: Session = Depends(get_db)):
    reqs = yaml.safe_load(load_requirements_yaml())
    vlans_req = reqs.get("vlans", [])
    
    # Check active fault
    active_fault_id = int(db.query(SystemState).filter(SystemState.key == "active_fault").first().value)
    
    result = []
    for v in vlans_req:
        status = "Healthy"
        if active_fault_id == 1 and v["id"] == 10:
            status = "Warning"  # Wrong gateway DHCP
        elif active_fault_id == 2 and v["id"] == 20:
            status = "Critical"  # Missing guest trunk VLAN
        elif active_fault_id == 3 and v["id"] == 10:
            status = "Critical"  # Broken subnet DHCP
        elif active_fault_id == 4 and v["id"] == 20:
            status = "Warning"  # DNS blocked
            
        result.append(VlanSummary(
            vlan_id=v["id"],
            name=v["name"],
            subnet=v["subnet"],
            gateway=v["gateway"],
            status=status
        ))
    return result

@app.get("/api/security-rules", response_model=List[SecurityRuleSummary])
def get_security_rules():
    reqs = yaml.safe_load(load_requirements_yaml())
    rules = reqs.get("security_rules", [])
    return [SecurityRuleSummary(
        source=str(r.get("source_vlan") or "Management"),
        destination=str(r.get("destination_vlan") or ", ".join(r.get("destination_devices", []))),
        protocol=r["protocol"],
        action=r["action"],
        reason=r["reason"]
    ) for r in rules]

@app.post("/api/validate", response_model=ValidationRunResponse)
def run_validation(db: Session = Depends(get_db)):
    try:
        reqs_yaml = load_requirements_yaml()
        
        # Get active configs
        configs = db.query(NetworkConfig).all()
        device_configs = {cfg.device_id: cfg.config_content for cfg in configs}
        
        # Run checker
        checks = run_assurance_validation(reqs_yaml, device_configs)
        
        # Count stats
        total_checks = len(checks)
        passed_checks = sum(1 for c in checks if c.status == "PASS")
        failed_checks = sum(1 for c in checks if c.status == "CRITICAL")
        warnings = sum(1 for c in checks if c.status == "WARNING")
        
        # Proportional health score
        score = int((passed_checks / total_checks) * 100) if total_checks > 0 else 100
        
        # Serialize checks
        serialized_results = json.dumps([c.dict() for c in checks])
        
        # Record history
        history_entry = ValidationHistory(
            score=score,
            total_checks=total_checks,
            passed_checks=passed_checks,
            failed_checks=failed_checks,
            warnings=warnings,
            results_json=serialized_results
        )
        db.add(history_entry)
        db.commit()
        db.refresh(history_entry)
        
        return ValidationRunResponse(
            id=history_entry.id,
            timestamp=history_entry.timestamp,
            score=history_entry.score,
            total_checks=history_entry.total_checks,
            passed_checks=history_entry.passed_checks,
            failed_checks=history_entry.failed_checks,
            warnings=history_entry.warnings,
            results=checks
        )
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Validation failed: {str(e)}")

@app.get("/api/validate/history", response_model=List[ValidationRunResponse])
def get_validation_history(db: Session = Depends(get_db)):
    history = db.query(ValidationHistory).order_by(ValidationHistory.timestamp.desc()).limit(10).all()
    result = []
    for h in history:
        result.append(ValidationRunResponse(
            id=h.id,
            timestamp=h.timestamp,
            score=h.score,
            total_checks=h.total_checks,
            passed_checks=h.passed_checks,
            failed_checks=h.failed_checks,
            warnings=h.warnings,
            results=[CheckResult(**item) for item in json.loads(h.results_json)]
        ))
    return result

@app.get("/api/faults", response_model=List[FaultScenario])
def get_faults(db: Session = Depends(get_db)):
    return FaultManager.get_all_scenarios(db)

@app.post("/api/faults/{fault_id}/inject")
def inject_fault(fault_id: int, db: Session = Depends(get_db)):
    success = FaultManager.inject_fault(db, fault_id)
    if not success:
        raise HTTPException(status_code=400, detail=f"Failed to inject fault {fault_id}")
    return {"message": f"Fault {fault_id} injected successfully"}

@app.post("/api/faults/{fault_id}/fix")
def fix_fault(fault_id: int, db: Session = Depends(get_db)):
    # Since we can just resolve whatever is active, let's verify if the active matches
    active_fault = db.query(SystemState).filter(SystemState.key == "active_fault").first()
    if not active_fault or active_fault.value == "0":
        return {"message": "No active fault to fix"}
    
    if int(active_fault.value) != fault_id:
        raise HTTPException(status_code=400, detail=f"Fault {fault_id} is not the current active fault")
        
    success = FaultManager.resolve_active_fault(db)
    if not success:
        raise HTTPException(status_code=400, detail="Failed to resolve active fault")
    return {"message": f"Fault {fault_id} resolved successfully"}

@app.post("/api/faults/reset")
def reset_network(db: Session = Depends(get_db)):
    # Resolves any active faults and returns configs back to base
    FaultManager.resolve_active_fault(db)
    
    # Reload and reseed configurations
    base_dir = os.path.dirname(__file__)
    devices = {
        "R1": "R1.cfg",
        "SW1": "SW1.cfg",
        "SW2": "SW2.cfg",
    }
    for dev_id, filename in devices.items():
        cfg_path = os.path.join(base_dir, "data", "cisco_configs", filename)
        if os.path.exists(cfg_path):
            with open(cfg_path, "r") as f:
                content = f.read()
            cfg = db.query(NetworkConfig).filter(NetworkConfig.device_id == dev_id).first()
            if cfg:
                cfg.config_content = content
    db.commit()
    return {"message": "Network configurations reset to baseline"}

@app.get("/api/reports")
def get_reports(db: Session = Depends(get_db)):
    reqs_yaml = load_requirements_yaml()
    report_data = ReportManager.generate_report_data(db, reqs_yaml)
    return report_data

@app.get("/api/troubleshooting-logs", response_model=List[LogEntry])
def get_logs(db: Session = Depends(get_db)):
    logs = db.query(TroubleshootingLog).order_by(TroubleshootingLog.timestamp.desc()).limit(30).all()
    return [LogEntry(
        id=log.id,
        timestamp=log.timestamp,
        fault_id=log.fault_id,
        fault_name=log.fault_name,
        action=log.action
    ) for log in logs]

@app.get("/api/status", response_model=SystemStatusSummary)
def get_system_status(db: Session = Depends(get_db)):
    reqs_yaml = load_requirements_yaml()
    configs = db.query(NetworkConfig).all()
    device_configs = {cfg.device_id: cfg.config_content for cfg in configs}
    
    checks = run_assurance_validation(reqs_yaml, device_configs)
    
    total_checks = len(checks)
    passed_checks = sum(1 for c in checks if c.status == "PASS")
    failed_checks = sum(1 for c in checks if c.status == "CRITICAL")
    warnings = sum(1 for c in checks if c.status == "WARNING")
    
    score = int((passed_checks / total_checks) * 100) if total_checks > 0 else 100
    
    # Active fault ID
    active_fault_id = int(db.query(SystemState).filter(SystemState.key == "active_fault").first().value)
    
    # Last scan details
    last_run = db.query(ValidationHistory).order_by(ValidationHistory.timestamp.desc()).first()
    last_scan_time = last_run.timestamp if last_run else datetime.utcnow()
    
    reqs = yaml.safe_load(reqs_yaml)
    total_devices = len(reqs.get("devices", []))
    total_vlans = len(reqs.get("vlans", []))
    total_rules = len(reqs.get("security_rules", []))
    
    # Count operational VLANS
    # All are operational unless affected by major fault
    vlans_operational = total_vlans
    if active_fault_id in [2, 3]: # VLAN 20 trunk broken or DHCP broken
        vlans_operational -= 1
        
    # Count security rules passing
    # ACL blocking DNS breaks 1 security check
    # Let's say all pass unless guest blocks are violated
    security_passing = total_rules
    if active_fault_id == 4:
        security_passing -= 1
        
    return SystemStatusSummary(
        network_health=score,
        devices_online=total_devices, # Simple topology status
        total_devices=total_devices,
        vlans_operational=vlans_operational,
        total_vlans=total_vlans,
        security_rules_passing=security_passing,
        total_security_rules=total_rules,
        checks_passing=passed_checks,
        total_checks=total_checks,
        active_fault=active_fault_id,
        last_scan=last_scan_time
    )

# Serve Frontend SPA Static Assets
frontend_dist = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "frontend", "dist"))
assets_path = os.path.join(frontend_dist, "assets")

if os.path.exists(assets_path):
    app.mount("/assets", StaticFiles(directory=assets_path), name="assets")

@app.get("/{catchall:path}")
def serve_frontend(catchall: str):
    if catchall.startswith("api"):
        raise HTTPException(status_code=404, detail="API route not found")
    
    index_path = os.path.join(frontend_dist, "index.html")
    if os.path.exists(index_path):
        return FileResponse(index_path)
    return HTMLResponse(
        content="<h2>Frontend build assets not found!</h2><p>Please run <code>npm run build</code> in the <code>frontend/</code> directory first.</p>",
        status_code=404
    )

