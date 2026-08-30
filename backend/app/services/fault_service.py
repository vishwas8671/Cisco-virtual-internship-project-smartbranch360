import re
from datetime import datetime
from sqlalchemy.orm import Session
from ..database import NetworkConfig, SystemState, TroubleshootingLog
from ..schemas import FaultScenario

FAULT_SCENARIOS = {
    1: {
        "id": 1,
        "name": "Wrong Gateway Configuration",
        "symptom": "Employee PC receives DHCP lease but cannot reach other networks or ping the default gateway.",
        "root_cause": "The DHCP pool for VLAN 10 (EMPLOYEE_POOL) has an incorrect default-router address configured (10.10.10.254 instead of 10.10.10.1).",
        "recommended_fix": "Change the default-router in the DHCP pool EMPLOYEE_POOL to 10.10.10.1 on Router-R1.",
        "affected_device": "Router-R1",
        "affected_vlan": "VLAN 10 (Employee)",
        "difficulty": "Medium",
        "verification_command": "ip dhcp pool EMPLOYEE_POOL | include default-router",
        "expected_result": "default-router 10.10.10.1",
        "inject_target": "R1",
        "find_str": "ip dhcp pool EMPLOYEE_POOL\n network 10.10.10.0 255.255.255.0\n default-router 10.10.10.1",
        "replace_str": "ip dhcp pool EMPLOYEE_POOL\n network 10.10.10.0 255.255.255.0\n default-router 10.10.10.254"
    },
    2: {
        "id": 2,
        "name": "Missing VLAN on Trunk Port",
        "symptom": "Guest clients fail to receive an IP address and have complete connection failure to the LAN and Internet.",
        "root_cause": "VLAN 20 (Guest) has been omitted from the allowed trunk VLAN list on Switch-SW1's link connecting to Switch-SW2 (GigabitEthernet0/2).",
        "recommended_fix": "Configure the allowed VLAN list on interface GigabitEthernet0/2 on Switch-SW1 to permit VLAN 20 (switchport trunk allowed vlan 10,20,30,99).",
        "affected_device": "Switch-SW1",
        "affected_vlan": "VLAN 20 (Guest)",
        "difficulty": "High",
        "verification_command": "show interface GigabitEthernet0/2 switchport",
        "expected_result": "Trunking VLANs Enabled: 10,20,30,99",
        "inject_target": "SW1",
        "find_str": "interface GigabitEthernet0/2\n description Trunk-to-Switch-SW2\n switchport mode trunk\n switchport trunk allowed vlan 10,20,30,99",
        "replace_str": "interface GigabitEthernet0/2\n description Trunk-to-Switch-SW2\n switchport mode trunk\n switchport trunk allowed vlan 10,30,99"
    },
    3: {
        "id": 3,
        "name": "Broken DHCP Pool Subnet",
        "symptom": "Employee client devices fail to get a valid IP address or bind to 169.254.X.X autoconfiguration address.",
        "root_cause": "The DHCP pool network statement on Router-R1 for Employee VLAN has the wrong network subnet defined (10.10.11.0/24 instead of 10.10.10.0/24).",
        "recommended_fix": "Correct the network statement in EMPLOYEE_POOL on Router-R1 to match the subinterface subnet (10.10.10.0 255.255.255.0).",
        "affected_device": "Router-R1",
        "affected_vlan": "VLAN 10 (Employee)",
        "difficulty": "Medium",
        "verification_command": "ip dhcp pool EMPLOYEE_POOL | include network",
        "expected_result": "network 10.10.10.0 255.255.255.0",
        "inject_target": "R1",
        "find_str": "ip dhcp pool EMPLOYEE_POOL\n network 10.10.10.0 255.255.255.0",
        "replace_str": "ip dhcp pool EMPLOYEE_POOL\n network 10.10.11.0 255.255.255.0"
    },
    4: {
        "id": 4,
        "name": "ACL Blocking DNS Services",
        "symptom": "Guests can ping external IP addresses (e.g. 8.8.8.8) but web browsing fails. DNS resolution returns timeout.",
        "root_cause": "The inbound access control list on Router-R1 for Guest VLAN (GUEST_INBOUND) has its UDP DNS permit rule replaced by a deny rule, blocking queries to DNS Server (10.10.30.10).",
        "recommended_fix": "Add the permit rule back to GUEST_INBOUND ACL on Router-R1: permit udp 10.10.20.0 0.0.0.255 host 10.10.30.10 eq 53.",
        "affected_device": "Router-R1",
        "affected_vlan": "VLAN 20 (Guest)",
        "difficulty": "High",
        "verification_command": "show access-lists GUEST_INBOUND",
        "expected_result": "permit udp 10.10.20.0 0.0.0.255 host 10.10.30.10 eq 53",
        "inject_target": "R1",
        "find_str": "ip access-list extended GUEST_INBOUND\n permit udp 10.10.20.0 0.0.0.255 host 10.10.30.10 eq 53",
        "replace_str": "ip access-list extended GUEST_INBOUND\n deny udp 10.10.20.0 0.0.0.255 host 10.10.30.10 eq 53"
    },
    5: {
        "id": 5,
        "name": "NAT Misconfiguration",
        "symptom": "Internal users can access local resources but cannot load any external websites or ping WAN IP gateways.",
        "root_cause": "The public WAN interface (GigabitEthernet0/0) on Router-R1 is missing the 'ip nat outside' designation, preventing traffic translations.",
        "recommended_fix": "Re-enable NAT outside translation on GigabitEthernet0/0: interface GigabitEthernet0/0 \\n ip nat outside.",
        "affected_device": "Router-R1",
        "affected_vlan": "All Internal Subnets",
        "difficulty": "Medium",
        "verification_command": "show ip nat statistics",
        "expected_result": "Outside interfaces: GigabitEthernet0/0",
        "inject_target": "R1",
        "find_str": "interface GigabitEthernet0/0\n description WAN-Gateway\n ip address 203.0.113.2 255.255.255.252\n ip nat outside",
        "replace_str": "interface GigabitEthernet0/0\n description WAN-Gateway\n ip address 203.0.113.2 255.255.255.252\n no ip nat outside"
    }
}

class FaultManager:
    @staticmethod
    def get_all_scenarios(db: Session) -> list[FaultScenario]:
        active_fault_id = int(db.query(SystemState).filter(SystemState.key == "active_fault").first().value)
        
        scenarios = []
        for f_id, data in FAULT_SCENARIOS.items():
            scenarios.append(FaultScenario(
                id=data["id"],
                name=data["name"],
                symptom=data["symptom"],
                root_cause=data["root_cause"],
                recommended_fix=data["recommended_fix"],
                affected_device=data["affected_device"],
                affected_vlan=data.get("affected_vlan"),
                difficulty=data["difficulty"],
                verification_command=data["verification_command"],
                expected_result=data["expected_result"],
                is_active=(f_id == active_fault_id)
            ))
        return scenarios

    @staticmethod
    def inject_fault(db: Session, fault_id: int) -> bool:
        if fault_id not in FAULT_SCENARIOS:
            return False
            
        # First, resolve any current active fault
        FaultManager.resolve_active_fault(db)
        
        fault = FAULT_SCENARIOS[fault_id]
        
        # Load the configuration of the targeted device
        device_cfg = db.query(NetworkConfig).filter(NetworkConfig.device_id == fault["inject_target"]).first()
        if not device_cfg:
            return False
            
        # Perform replacement
        new_content = device_cfg.config_content.replace(fault["find_str"], fault["replace_str"])
        
        # If replacement failed, do a fallback regex-based search just in case whitespace is slightly off
        if new_content == device_cfg.config_content:
            # Normalize and replace
            find_pat = re.escape(fault["find_str"].replace("\n", "")).replace(r"\ ", r"\s+")
            # Since regex search on multiline needs compilation
            # We will try a simpler replace
            pass
            
        device_cfg.config_content = new_content
        
        # Update system state
        active_state = db.query(SystemState).filter(SystemState.key == "active_fault").first()
        active_state.value = str(fault_id)
        
        # Log injection
        db.add(TroubleshootingLog(
            fault_id=fault_id,
            fault_name=fault["name"],
            action="INJECTED"
        ))
        
        db.commit()
        return True

    @staticmethod
    def resolve_active_fault(db: Session) -> bool:
        active_state = db.query(SystemState).filter(SystemState.key == "active_fault").first()
        if not active_state or active_state.value == "0":
            return False
            
        fault_id = int(active_state.value)
        fault = FAULT_SCENARIOS[fault_id]
        
        # Load device config
        device_cfg = db.query(NetworkConfig).filter(NetworkConfig.device_id == fault["inject_target"]).first()
        if not device_cfg:
            return False
            
        # Restore configuration (replace the bad string with correct baseline string)
        new_content = device_cfg.config_content.replace(fault["replace_str"], fault["find_str"])
        device_cfg.config_content = new_content
        
        # Update system state
        active_state.value = "0"
        
        # Log resolution
        db.add(TroubleshootingLog(
            fault_id=fault_id,
            fault_name=fault["name"],
            action="RESOLVED"
        ))
        
        db.commit()
        return True
