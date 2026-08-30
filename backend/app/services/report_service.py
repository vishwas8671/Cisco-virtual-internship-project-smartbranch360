import json
from datetime import datetime
from sqlalchemy.orm import Session
from ..database import NetworkConfig, SystemState, ValidationHistory, TroubleshootingLog
from ..validators.assurance_engine import run_assurance_validation

class ReportManager:
    @staticmethod
    def generate_report_data(db: Session, requirements_yaml: str) -> dict:
        # Get configurations
        configs = db.query(NetworkConfig).all()
        device_configs = {cfg.device_id: cfg.config_content for cfg in configs}
        
        # Run validation to get current checks
        checks = run_assurance_validation(requirements_yaml, device_configs)
        
        # Count statuses
        total_checks = len(checks)
        passed_checks = sum(1 for c in checks if c.status == "PASS")
        failed_checks = sum(1 for c in checks if c.status == "CRITICAL")
        warnings = sum(1 for c in checks if c.status == "WARNING")
        
        # Calculate Network Health Score based on weights:
        # Connectivity/VLAN (4 checks: definition & gateways) -> 35 pts
        # DHCP Config (2 checks) -> 15 pts
        # NAT Config (1 check) -> 15 pts
        # Security rules & DNS ACL (4 checks) -> 25 pts
        # SSH access restrictions (1 check) -> 10 pts
        # Let's calculate score out of 100 based on passing percentage, 
        # or map each check status to a score. Let's make it proportional to passing checks.
        score = int((passed_checks / total_checks) * 100) if total_checks > 0 else 100

        # Get logs
        logs = db.query(TroubleshootingLog).order_by(TroubleshootingLog.timestamp.desc()).limit(20).all()
        log_entries = [{
            "id": log.id,
            "timestamp": log.timestamp.isoformat(),
            "fault_id": log.fault_id,
            "fault_name": log.fault_name,
            "action": log.action
        } for log in logs]
        
        active_fault_id = int(db.query(SystemState).filter(SystemState.key == "active_fault").first().value)

        report = {
            "title": "SmartBranch 360 - Automated Network Assurance Report",
            "timestamp": datetime.utcnow().isoformat(),
            "health_score": score,
            "summary": {
                "total_checks": total_checks,
                "passed_checks": passed_checks,
                "failed_checks": failed_checks,
                "warnings": warnings
            },
            "active_fault_id": active_fault_id,
            "checks": [c.dict() for c in checks],
            "troubleshooting_logs": log_entries,
            "device_inventory": [
                {"id": "R1", "name": "Router-R1", "type": "Router", "ip": "10.10.99.1", "status": "Online"},
                {"id": "SW1", "name": "Switch-SW1", "type": "Switch", "ip": "10.10.99.2", "status": "Online"},
                {"id": "SW2", "name": "Switch-SW2", "type": "Switch", "ip": "10.10.99.3", "status": "Online"},
                {"id": "AP1", "name": "AP-AP1", "type": "Wireless AP", "ip": "10.10.99.4", "status": "Online"},
                {"id": "SRV1", "name": "Server-SRV1", "type": "Server", "ip": "10.10.30.10", "status": "Online"},
            ]
        }
        return report
