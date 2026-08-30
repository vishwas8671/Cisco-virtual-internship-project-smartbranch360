import os
import yaml
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, NetworkConfig, SystemState, TroubleshootingLog
from app.validators.assurance_engine import run_assurance_validation, CiscoConfigParser
from app.services.fault_service import FaultManager, FAULT_SCENARIOS

# Setup in-memory SQLite database for tests
@pytest.fixture(name="db_session")
def fixture_db_session():
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)
    
    db = TestingSessionLocal()
    try:
        # Seed test db
        db.add(SystemState(key="active_fault", value="0"))
        
        # Load baseline configs
        base_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "app"))
        devices = {
            "R1": "R1.cfg",
            "SW1": "SW1.cfg",
            "SW2": "SW2.cfg",
        }
        for dev_id, filename in devices.items():
            cfg_path = os.path.join(base_dir, "data", "cisco_configs", filename)
            with open(cfg_path, "r") as f:
                content = f.read()
            db.add(NetworkConfig(device_id=dev_id, device_name=f"Device-{dev_id}", config_content=content))
        db.commit()
        
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=engine)

@pytest.fixture(name="requirements_yaml")
def fixture_requirements_yaml():
    yaml_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "app", "data", "smartbranch360.yaml"))
    with open(yaml_path, "r") as f:
        return f.read()

def test_parser_hostname():
    config = "hostname Router-R1\ninterface Gig0/1\n!"
    parser = CiscoConfigParser(config)
    assert parser.get_hostname() == "Router-R1"

def test_parser_interfaces():
    config = """
    interface GigabitEthernet0/1.10
     description Employee
     encapsulation dot1Q 10
     ip address 10.10.10.1 255.255.255.0
     ip nat inside
     ip access-group EMPLOYEE_INBOUND in
    !
    """
    parser = CiscoConfigParser(config)
    ints = parser.get_interfaces()
    assert "GigabitEthernet0/1.10" in ints
    iface = ints["GigabitEthernet0/1.10"]
    assert iface["ip_address"] == "10.10.10.1"
    assert iface["subnet_mask"] == "255.255.255.0"
    assert iface["encapsulation_vlan"] == 10
    assert iface["nat"] == "inside"
    assert iface["access_group"].get("in") == "EMPLOYEE_INBOUND"

def test_baseline_validation_passes(db_session, requirements_yaml):
    configs = db_session.query(NetworkConfig).all()
    device_configs = {cfg.device_id: cfg.config_content for cfg in configs}
    
    checks = run_assurance_validation(requirements_yaml, device_configs)
    
    # Assert that all checks pass in the baseline state
    failed_checks = [c for c in checks if c.status == "CRITICAL"]
    assert len(failed_checks) == 0, f"Failed checks detected: {[c.check_name for c in failed_checks]}"

def test_fault_wrong_gateway(db_session, requirements_yaml):
    # Inject Fault 1
    success = FaultManager.inject_fault(db_session, 1)
    assert success is True
    
    # Validate
    configs = db_session.query(NetworkConfig).all()
    device_configs = {cfg.device_id: cfg.config_content for cfg in configs}
    checks = run_assurance_validation(requirements_yaml, device_configs)
    
    # Find DHCP pool check for Employee pool
    employee_dhcp_checks = [c for c in checks if "DHCP Pool EMPLOYEE_POOL" in c.check_name]
    assert len(employee_dhcp_checks) > 0
    assert employee_dhcp_checks[0].status == "CRITICAL"
    assert "Gateway" in employee_dhcp_checks[0].actual
    
    # Resolve
    success_resolve = FaultManager.resolve_active_fault(db_session)
    assert success_resolve is True
    
    # Re-validate
    configs = db_session.query(NetworkConfig).all()
    device_configs = {cfg.device_id: cfg.config_content for cfg in configs}
    checks = run_assurance_validation(requirements_yaml, device_configs)
    assert len([c for c in checks if c.status == "CRITICAL"]) == 0

def test_fault_missing_vlan_trunk(db_session, requirements_yaml):
    # Inject Fault 2
    success = FaultManager.inject_fault(db_session, 2)
    assert success is True
    
    # Validate
    configs = db_session.query(NetworkConfig).all()
    device_configs = {cfg.device_id: cfg.config_content for cfg in configs}
    checks = run_assurance_validation(requirements_yaml, device_configs)
    
    # Trunk Allowed VLANs (Trunk-to-Switch-SW2) should fail
    trunk_checks = [c for c in checks if "Trunk-to-Switch-SW2" in c.check_name]
    assert len(trunk_checks) > 0
    assert trunk_checks[0].status == "CRITICAL"
    assert "Missing VLANs on trunk" in trunk_checks[0].actual
    
    # Resolve
    success_resolve = FaultManager.resolve_active_fault(db_session)
    assert success_resolve is True

def test_fault_broken_dhcp(db_session, requirements_yaml):
    # Inject Fault 3
    success = FaultManager.inject_fault(db_session, 3)
    assert success is True
    
    # Validate
    configs = db_session.query(NetworkConfig).all()
    device_configs = {cfg.device_id: cfg.config_content for cfg in configs}
    checks = run_assurance_validation(requirements_yaml, device_configs)
    
    employee_dhcp_checks = [c for c in checks if "DHCP Pool EMPLOYEE_POOL" in c.check_name]
    assert len(employee_dhcp_checks) > 0
    assert employee_dhcp_checks[0].status == "CRITICAL"
    assert "Network" in employee_dhcp_checks[0].actual

def test_fault_acl_blocking_dns(db_session, requirements_yaml):
    # Inject Fault 4
    success = FaultManager.inject_fault(db_session, 4)
    assert success is True
    
    # Validate
    configs = db_session.query(NetworkConfig).all()
    device_configs = {cfg.device_id: cfg.config_content for cfg in configs}
    checks = run_assurance_validation(requirements_yaml, device_configs)
    
    dns_checks = [c for c in checks if "Guest DNS Access Reachability" in c.check_name]
    assert len(dns_checks) > 0
    assert dns_checks[0].status == "CRITICAL"

def test_fault_nat_misconfiguration(db_session, requirements_yaml):
    # Inject Fault 5
    success = FaultManager.inject_fault(db_session, 5)
    assert success is True
    
    # Validate
    configs = db_session.query(NetworkConfig).all()
    device_configs = {cfg.device_id: cfg.config_content for cfg in configs}
    checks = run_assurance_validation(requirements_yaml, device_configs)
    
    nat_checks = [c for c in checks if "NAT Overload Configuration" in c.check_name]
    assert len(nat_checks) > 0
    assert nat_checks[0].status == "CRITICAL"
    assert "Outside interface GigabitEthernet0/0 misconfigured" in nat_checks[0].actual
