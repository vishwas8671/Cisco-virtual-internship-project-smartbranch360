from pydantic import BaseModel
from datetime import datetime
from typing import List, Optional, Any

class DeviceSummary(BaseModel):
    id: str
    name: str
    type: str
    ip: str
    status: str

class VlanSummary(BaseModel):
    vlan_id: int
    name: str
    subnet: str
    gateway: str
    status: str

class SecurityRuleSummary(BaseModel):
    source: str
    destination: str
    protocol: str
    action: str
    reason: str

class CheckResult(BaseModel):
    status: str  # 'PASS', 'WARNING', 'CRITICAL'
    check_name: str
    device: str
    evidence: str
    expected: str
    actual: str
    severity: str  # 'Low', 'Medium', 'High'
    recommendation: Optional[str] = None

class ValidationRunResponse(BaseModel):
    id: Optional[int] = None
    timestamp: datetime
    score: int
    total_checks: int
    passed_checks: int
    failed_checks: int
    warnings: int
    results: List[CheckResult]

class FaultScenario(BaseModel):
    id: int
    name: str
    symptom: str
    root_cause: str
    recommended_fix: str
    affected_device: str
    affected_vlan: Optional[str] = None
    difficulty: str
    verification_command: str
    expected_result: str
    is_active: bool

class LogEntry(BaseModel):
    id: int
    timestamp: datetime
    fault_id: int
    fault_name: str
    action: str

class SystemStatusSummary(BaseModel):
    network_health: int
    devices_online: int
    total_devices: int
    vlans_operational: int
    total_vlans: int
    security_rules_passing: int
    total_security_rules: int
    checks_passing: int
    total_checks: int
    active_fault: int
    last_scan: Optional[datetime] = None

class ConfigUpdateRequest(BaseModel):
    config_content: str
