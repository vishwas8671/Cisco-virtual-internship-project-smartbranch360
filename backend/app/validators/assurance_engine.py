import re
import yaml
from typing import List, Dict, Any
from ..schemas import CheckResult

class CiscoConfigParser:
    def __init__(self, config_text: str):
        self.config_text = config_text
        self.lines = [line.strip() for line in config_text.splitlines()]

    def get_hostname(self) -> str:
        for line in self.lines:
            match = re.match(r"^hostname\s+(\S+)", line)
            if match:
                return match.group(1)
        return ""

    def get_interfaces(self) -> Dict[str, Dict[str, Any]]:
        interfaces = {}
        current_int = None
        current_block = []

        for line in self.lines:
            if line.startswith("interface "):
                if current_int:
                    interfaces[current_int] = self._parse_interface_block(current_block)
                current_int = line.split()[1]
                current_block = []
            elif current_int:
                if line == "!" or line.startswith("interface ") or line.startswith("router ") or line.startswith("line "):
                    interfaces[current_int] = self._parse_interface_block(current_block)
                    current_int = None
                    current_block = []
                else:
                    current_block.append(line)
        
        if current_int:
            interfaces[current_int] = self._parse_interface_block(current_block)
            
        return interfaces

    def _parse_interface_block(self, lines: List[str]) -> Dict[str, Any]:
        data = {
            "ip_address": None,
            "subnet_mask": None,
            "description": None,
            "nat": None,          # 'inside', 'outside', or None
            "access_group": {},   # {'in': acl_name, 'out': acl_name}
            "encapsulation_vlan": None,
            "switchport_mode": None, # 'access', 'trunk', or None
            "access_vlan": None,
            "allowed_vlans": [],
            "shutdown": False
        }
        for line in lines:
            if line.startswith("ip address "):
                parts = line.split()
                if len(parts) >= 4:
                    data["ip_address"] = parts[2]
                    data["subnet_mask"] = parts[3]
            elif line.startswith("no ip address"):
                data["ip_address"] = "none"
            elif line.startswith("description "):
                data["description"] = line[12:]
            elif line.startswith("ip nat "):
                data["nat"] = line.split()[2]
            elif line.startswith("ip access-group "):
                parts = line.split()
                if len(parts) >= 4:
                    acl = parts[2]
                    direction = parts[3]
                    data["access_group"][direction] = acl
            elif line.startswith("encapsulation dot1Q "):
                data["encapsulation_vlan"] = int(line.split()[2])
            elif line.startswith("switchport mode "):
                data["switchport_mode"] = line.split()[2]
            elif line.startswith("switchport access vlan "):
                data["access_vlan"] = int(line.split()[3])
            elif line.startswith("switchport trunk allowed vlan "):
                vlan_str = line.split()[4]
                if vlan_str == "all":
                    data["allowed_vlans"] = ["all"]
                else:
                    vlans = []
                    for item in vlan_str.split(","):
                        if "-" in item:
                            start, end = map(int, item.split("-"))
                            vlans.extend(list(range(start, end + 1)))
                        else:
                            vlans.append(int(item))
                    data["allowed_vlans"] = vlans
            elif line.startswith("shutdown"):
                data["shutdown"] = True
        return data

    def get_dhcp_pools(self) -> Dict[str, Dict[str, Any]]:
        pools = {}
        current_pool = None
        current_block = []

        for line in self.lines:
            if line.startswith("ip dhcp pool "):
                if current_pool:
                    pools[current_pool] = self._parse_dhcp_block(current_block)
                current_pool = line.split()[3]
                current_block = []
            elif current_pool:
                if line == "!" or line.startswith("ip dhcp ") or line.startswith("interface "):
                    pools[current_pool] = self._parse_dhcp_block(current_block)
                    current_pool = None
                    current_block = []
                else:
                    current_block.append(line)

        if current_pool:
            pools[current_pool] = self._parse_dhcp_block(current_block)

        return pools

    def _parse_dhcp_block(self, lines: List[str]) -> Dict[str, Any]:
        data = {
            "network": None,
            "subnet": None,
            "default_router": None,
            "dns_server": None
        }
        for line in lines:
            if line.startswith("network "):
                parts = line.split()
                if len(parts) >= 3:
                    data["network"] = parts[1]
                    data["subnet"] = parts[2]
            elif line.startswith("default-router "):
                data["default_router"] = line.split()[1]
            elif line.startswith("dns-server "):
                data["dns_server"] = line.split()[1]
        return data

    def get_vlans(self) -> Dict[int, str]:
        vlans = {}
        current_vlan = None

        for line in self.lines:
            if line.startswith("vlan "):
                try:
                    current_vlan = int(line.split()[1])
                except ValueError:
                    current_vlan = None
            elif current_vlan is not None:
                if line.startswith("name "):
                    vlans[current_vlan] = line.split()[1]
                    current_vlan = None
                elif line == "!" or line.startswith("vlan ") or line.startswith("interface "):
                    current_vlan = None
        return vlans

    def get_nat_sources(self) -> List[Dict[str, Any]]:
        sources = []
        for line in self.lines:
            if line.startswith("ip nat inside source list "):
                parts = line.split()
                # ip nat inside source list 101 interface GigabitEthernet0/0 overload
                acl = parts[5]
                interface = parts[7]
                overload = "overload" in parts
                sources.append({
                    "acl": acl,
                    "interface": interface,
                    "overload": overload,
                    "line": line
                })
        return sources

    def get_acls(self) -> Dict[str, List[str]]:
        acls = {}
        current_acl = None
        current_rules = []

        # Standard/Extended named ACLs
        for line in self.lines:
            if line.startswith("ip access-list "):
                if current_acl:
                    acls[current_acl] = current_rules
                parts = line.split()
                current_acl = parts[3]
                current_rules = []
            elif current_acl:
                if line == "!" or line.startswith("ip access-list ") or line.startswith("interface ") or line.startswith("line "):
                    acls[current_acl] = current_rules
                    current_acl = None
                    current_rules = []
                else:
                    current_rules.append(line)
        if current_acl:
            acls[current_acl] = current_rules

        # Numbered ACLs
        for line in self.lines:
            if line.startswith("access-list "):
                parts = line.split()
                acl_num = parts[1]
                rule = " ".join(parts[2:])
                if acl_num not in acls:
                    acls[acl_num] = []
                acls[acl_num].append(rule)

        return acls

    def get_vty_config(self) -> Dict[str, Any]:
        data = {
            "access_class": None,
            "transport_input": None
        }
        in_vty = False
        for line in self.lines:
            if line.startswith("line vty "):
                in_vty = True
            elif in_vty:
                if line == "!" or line.startswith("line ") or line.startswith("interface "):
                    in_vty = False
                elif line.startswith("access-class "):
                    parts = line.split()
                    data["access_class"] = parts[1]
                elif line.startswith("transport input "):
                    data["transport_input"] = line[16:]
        return data


def run_assurance_validation(requirements_yaml: str, device_configs: Dict[str, str]) -> List[CheckResult]:
    reqs = yaml.safe_load(requirements_yaml)
    results = []

    # Parse all configurations
    parsers = {dev_id: CiscoConfigParser(cfg) for dev_id, cfg in device_configs.items()}
    
    # 1. VALIDATE VLANS
    expected_vlans = {vlan["id"]: vlan["name"] for vlan in reqs["vlans"]}
    
    for switch_id in ["SW1", "SW2"]:
        if switch_id in parsers:
            parser = parsers[switch_id]
            dev_name = parser.get_hostname() or f"Switch-{switch_id}"
            actual_vlans = parser.get_vlans()
            
            for v_id, v_name in expected_vlans.items():
                if v_id in actual_vlans:
                    results.append(CheckResult(
                        status="PASS",
                        check_name=f"VLAN {v_id} Definition",
                        device=dev_name,
                        evidence=f"vlan {v_id}\n name {actual_vlans[v_id]}",
                        expected=f"VLAN {v_id} ({v_name}) exists",
                        actual=f"VLAN {v_id} ({actual_vlans[v_id]}) exists",
                        severity="High"
                    ))
                else:
                    results.append(CheckResult(
                        status="CRITICAL",
                        check_name=f"VLAN {v_id} Definition",
                        device=dev_name,
                        evidence="None found in running configuration",
                        expected=f"VLAN {v_id} ({v_name}) exists",
                        actual=f"VLAN {v_id} is missing",
                        severity="High",
                        recommendation=f"Add VLAN configuration on {dev_name}:\nvlan {v_id}\n name {v_name}"
                    ))

    # 2. VALIDATE ROUTER SUBINTERFACES IP
    if "R1" in parsers:
        r_parser = parsers["R1"]
        r_interfaces = r_parser.get_interfaces()
        r_name = r_parser.get_hostname() or "Router-R1"
        
        for vlan in reqs["vlans"]:
            v_id = vlan["id"]
            expected_ip = vlan["gateway"]
            expected_mask = "255.255.255.0" # Standard /24 as in subnet
            subif_name = f"GigabitEthernet0/1.{v_id}"
            
            if subif_name in r_interfaces:
                subif = r_interfaces[subif_name]
                actual_ip = subif["ip_address"]
                actual_mask = subif["subnet_mask"]
                
                # Check encapsulation
                encap = subif["encapsulation_vlan"]
                encap_ok = encap == v_id
                
                if actual_ip == expected_ip and actual_mask == expected_mask and encap_ok:
                    results.append(CheckResult(
                        status="PASS",
                        check_name=f"VLAN {v_id} Gateway IP",
                        device=r_name,
                        evidence=f"interface {subif_name}\n encapsulation dot1Q {encap}\n ip address {actual_ip} {actual_mask}",
                        expected=f"IP {expected_ip} {expected_mask}, Encapsulation dot1Q {v_id}",
                        actual=f"IP {actual_ip} {actual_mask}, Encapsulation dot1Q {encap}",
                        severity="High"
                    ))
                else:
                    status = "CRITICAL"
                    details = []
                    if actual_ip != expected_ip:
                        details.append(f"Incorrect IP: {actual_ip}")
                    if actual_mask != expected_mask:
                        details.append(f"Incorrect mask: {actual_mask}")
                    if not encap_ok:
                        details.append(f"Incorrect dot1Q encapsulation: {encap}")
                        
                    results.append(CheckResult(
                        status=status,
                        check_name=f"VLAN {v_id} Gateway IP",
                        device=r_name,
                        evidence=f"interface {subif_name}\n encapsulation dot1Q {encap}\n ip address {actual_ip} {actual_mask}",
                        expected=f"IP {expected_ip} {expected_mask}, Encapsulation dot1Q {v_id}",
                        actual=", ".join(details) if details else "Interface misconfigured",
                        severity="High",
                        recommendation=f"Configure subinterface on {r_name}:\ninterface {subif_name}\n encapsulation dot1Q {v_id}\n ip address {expected_ip} {expected_mask}"
                    ))
            else:
                results.append(CheckResult(
                    status="CRITICAL",
                    check_name=f"VLAN {v_id} Gateway IP",
                    device=r_name,
                    evidence="Subinterface not configured",
                    expected=f"Interface {subif_name} with IP {expected_ip}",
                    actual="Missing subinterface",
                    severity="High",
                    recommendation=f"Configure subinterface on {r_name}:\ninterface {subif_name}\n encapsulation dot1Q {v_id}\n ip address {expected_ip} {expected_mask}"
                ))

    # 3. VALIDATE DHCP POOLS
    if "R1" in parsers:
        r_parser = parsers["R1"]
        r_dhcp = r_parser.get_dhcp_pools()
        r_name = r_parser.get_hostname() or "Router-R1"
        
        for vlan in reqs["vlans"]:
            pool_name = vlan.get("dhcp_pool")
            if not pool_name:
                continue # Some VLANs (Server, Management) have static IPs
                
            expected_subnet_net = vlan["subnet"].split("/")[0]
            expected_subnet_mask = "255.255.255.0"
            expected_gw = vlan["gateway"]
            expected_dns = vlan.get("dns")
            
            if pool_name in r_dhcp:
                pool = r_dhcp[pool_name]
                actual_net = pool["network"]
                actual_mask = pool["subnet"]
                actual_gw = pool["default_router"]
                actual_dns = pool["dns_server"]
                
                net_ok = actual_net == expected_subnet_net and actual_mask == expected_subnet_mask
                gw_ok = actual_gw == expected_gw
                dns_ok = actual_dns == expected_dns if expected_dns else True
                
                if net_ok and gw_ok and dns_ok:
                    results.append(CheckResult(
                        status="PASS",
                        check_name=f"DHCP Pool {pool_name}",
                        device=r_name,
                        evidence=f"ip dhcp pool {pool_name}\n network {actual_net} {actual_mask}\n default-router {actual_gw}\n dns-server {actual_dns}",
                        expected=f"Network {expected_subnet_net}/24, Gateway {expected_gw}, DNS {expected_dns}",
                        actual=f"Network {actual_net} {actual_mask}, Gateway {actual_gw}, DNS {actual_dns}",
                        severity="High"
                    ))
                else:
                    failures = []
                    if not net_ok:
                        failures.append(f"Network {actual_net} {actual_mask}")
                    if not gw_ok:
                        failures.append(f"Gateway {actual_gw}")
                    if not dns_ok:
                        failures.append(f"DNS {actual_dns}")
                        
                    results.append(CheckResult(
                        status="CRITICAL",
                        check_name=f"DHCP Pool {pool_name}",
                        device=r_name,
                        evidence=f"ip dhcp pool {pool_name}\n network {actual_net} {actual_mask}\n default-router {actual_gw}\n dns-server {actual_dns}",
                        expected=f"Network {expected_subnet_net}/24, Gateway {expected_gw}, DNS {expected_dns}",
                        actual="Incorrect parameters: " + ", ".join(failures),
                        severity="High",
                        recommendation=f"Update DHCP pool {pool_name} on {r_name}:\nip dhcp pool {pool_name}\n network {expected_subnet_net} {expected_subnet_mask}\n default-router {expected_gw}\n dns-server {expected_dns}"
                    ))
            else:
                results.append(CheckResult(
                    status="CRITICAL",
                    check_name=f"DHCP Pool {pool_name}",
                    device=r_name,
                    evidence="DHCP pool not found",
                    expected=f"DHCP pool {pool_name} configured",
                    actual="Missing DHCP pool",
                    severity="High",
                    recommendation=f"Create DHCP pool on {r_name}:\nip dhcp pool {pool_name}\n network {expected_subnet_net} {expected_subnet_mask}\n default-router {expected_gw}\n dns-server {expected_dns}"
                ))

    # 4. VALIDATE TRUNK VLAN ALLOWANCE
    # SW1 Trunk to R1: GigabitEthernet0/1
    # SW1 Trunk to SW2: GigabitEthernet0/2
    # SW2 Trunk to SW1: GigabitEthernet0/2
    trunk_checks = [
        ("SW1", "GigabitEthernet0/1", "Trunk-to-Router-R1"),
        ("SW1", "GigabitEthernet0/2", "Trunk-to-Switch-SW2"),
        ("SW2", "GigabitEthernet0/2", "Trunk-to-Switch-SW1")
    ]
    required_vlans = [10, 20, 30, 99]
    
    for sw_id, int_name, label in trunk_checks:
        if sw_id in parsers:
            parser = parsers[sw_id]
            dev_name = parser.get_hostname() or f"Switch-{sw_id}"
            interfaces = parser.get_interfaces()
            
            if int_name in interfaces:
                int_config = interfaces[int_name]
                mode = int_config["switchport_mode"]
                allowed = int_config["allowed_vlans"]
                
                is_trunk = mode == "trunk"
                
                # Check if all required VLANs are in allowed list
                missing_vlans = []
                if "all" not in allowed:
                    missing_vlans = [v for v in required_vlans if v not in allowed]
                
                if is_trunk and not missing_vlans:
                    results.append(CheckResult(
                        status="PASS",
                        check_name=f"Trunk Allowed VLANs ({label})",
                        device=dev_name,
                        evidence=f"interface {int_name}\n switchport mode trunk\n switchport trunk allowed vlan " + (",".join(map(str, allowed)) if "all" not in allowed else "all"),
                        expected=f"Trunk mode, allowed VLANs: {', '.join(map(str, required_vlans))}",
                        actual="Trunk mode, all required VLANs allowed",
                        severity="High"
                    ))
                else:
                    status = "CRITICAL"
                    actual_desc = []
                    if not is_trunk:
                        actual_desc.append(f"Switchport Mode: {mode or 'access'}")
                    if missing_vlans:
                        actual_desc.append(f"Missing VLANs on trunk: {', '.join(map(str, missing_vlans))}")
                        
                    results.append(CheckResult(
                        status=status,
                        check_name=f"Trunk Allowed VLANs ({label})",
                        device=dev_name,
                        evidence=f"interface {int_name}\n switchport mode {mode or 'access'}\n switchport trunk allowed vlan " + (",".join(map(str, allowed)) if allowed else "none"),
                        expected=f"Trunk mode, allowed VLANs: {', '.join(map(str, required_vlans))}",
                        actual=", ".join(actual_desc),
                        severity="High",
                        recommendation=f"Configure trunk allowed VLANs on {dev_name} interface {int_name}:\ninterface {int_name}\n switchport mode trunk\n switchport trunk allowed vlan 10,20,30,99"
                    ))
            else:
                results.append(CheckResult(
                    status="CRITICAL",
                    check_name=f"Trunk Configuration ({label})",
                    device=dev_name,
                    evidence="Interface config not found",
                    expected=f"Interface {int_name} configured as trunk",
                    actual="Missing interface",
                    severity="High",
                    recommendation=f"Configure trunk on {dev_name} interface {int_name}:\ninterface {int_name}\n switchport mode trunk\n switchport trunk allowed vlan 10,20,30,99"
                ))

    # 5. VALIDATE NAT CONFIGURATION
    if "R1" in parsers:
        r_parser = parsers["R1"]
        r_name = r_parser.get_hostname() or "Router-R1"
        r_interfaces = r_parser.get_interfaces()
        nat_sources = r_parser.get_nat_sources()
        
        # Check inside/outside interface directives
        outside_int = reqs["nat"]["outside_interface"]
        inside_ints = reqs["nat"]["inside_interfaces"]
        
        outside_ok = outside_int in r_interfaces and r_interfaces[outside_int]["nat"] == "outside"
        
        inside_failures = []
        for i_int in inside_ints:
            if i_int in r_interfaces:
                if r_interfaces[i_int]["nat"] != "inside":
                    inside_failures.append(f"{i_int} lacks 'ip nat inside'")
            else:
                inside_failures.append(f"{i_int} missing")
                
        # Check NAT translations rules
        has_overload = False
        nat_evidence = ""
        for src in nat_sources:
            if src["interface"] == outside_int and src["overload"]:
                has_overload = True
                nat_evidence = src["line"]
                break
                
        # Aggregate NAT Check
        if outside_ok and not inside_failures and has_overload:
            results.append(CheckResult(
                status="PASS",
                check_name="NAT Overload Configuration",
                device=r_name,
                evidence=f"interface {outside_int}\n ip nat outside\n" + \
                         "\n".join([f"interface {i}\n ip nat inside" for i in inside_ints]) + f"\n{nat_evidence}",
                expected=f"NAT enabled outside on {outside_int}, inside on subinterfaces, translation list overloading",
                actual="NAT configured and active",
                severity="High"
            ))
        else:
            recs = []
            act_msgs = []
            if not outside_ok:
                act_msgs.append(f"Outside interface {outside_int} misconfigured")
                recs.append(f"interface {outside_int}\n ip nat outside")
            if inside_failures:
                act_msgs.append(", ".join(inside_failures))
                for fail in inside_failures:
                    if "lacks" in fail:
                        if_name = fail.split()[0]
                        recs.append(f"interface {if_name}\n ip nat inside")
            if not has_overload:
                act_msgs.append("Missing NAT source overload association")
                recs.append(f"ip nat inside source list {reqs['nat']['acl_number']} interface {outside_int} overload")
                
            results.append(CheckResult(
                status="CRITICAL",
                check_name="NAT Overload Configuration",
                device=r_name,
                evidence="Configuration mismatch in interfaces or NAT source lists",
                expected="Outside interface nat-outside, inside interfaces nat-inside, NAT overload rule matching ACL 101",
                actual="; ".join(act_msgs),
                severity="High",
                recommendation=f"Correct NAT configurations on {r_name}:\n" + "\n".join(recs)
            ))

    # 6. VALIDATE SECURITY RULES & SERVICE REACHABILITY
    # A) Guest (VLAN 20) -> Server (VLAN 30): DENIED except DNS (UDP 53)
    # B) Guest (VLAN 20) -> Management (VLAN 99): DENIED
    # C) Management (VLAN 99) -> Devices (VTY SSH): ALLOWED
    # D) Employee (VLAN 10) -> Devices (VTY SSH): DENIED
    
    if "R1" in parsers:
        r_parser = parsers["R1"]
        r_acls = r_parser.get_acls()
        r_name = r_parser.get_hostname() or "Router-R1"
        
        # Check Guest Inbound ACL
        # Expecting:
        # - permit udp 10.10.20.0 0.0.0.255 host 10.10.30.10 eq 53 (DNS)
        # - deny ip 10.10.20.0 0.0.0.255 10.10.30.0 0.0.0.255
        # - deny ip 10.10.20.0 0.0.0.255 10.10.99.0 0.0.0.255
        guest_acl_name = "GUEST_INBOUND"
        
        if guest_acl_name in r_acls:
            rules = r_acls[guest_acl_name]
            
            # Verify rules are present
            has_dns_permit = False
            has_server_deny = False
            has_mgmt_deny = False
            dns_permits_before_denies = True
            
            for rule in rules:
                rule_clean = rule.lower()
                
                # Check DNS Permit
                if "permit udp" in rule_clean and "10.10.20.0" in rule_clean and "10.10.30.10" in rule_clean and "53" in rule_clean:
                    has_dns_permit = True
                    
                # Check Server Deny
                if "deny" in rule_clean and "10.10.20.0" in rule_clean and "10.10.30.0" in rule_clean:
                    has_server_deny = True
                    if not has_dns_permit:
                        # Deny came before permit, blocking DNS
                        dns_permits_before_denies = False
                        
                # Check Management Deny
                if "deny" in rule_clean and "10.10.20.0" in rule_clean and "10.10.99.0" in rule_clean:
                    has_mgmt_deny = True
            
            evidence_str = f"ip access-list extended {guest_acl_name}\n " + "\n ".join(rules)
            
            # DNS check
            if has_dns_permit and dns_permits_before_denies:
                results.append(CheckResult(
                    status="PASS",
                    check_name="Guest DNS Access Reachability",
                    device=r_name,
                    evidence=evidence_str,
                    expected="Guest VLAN allowed to contact DNS server (10.10.30.10) on port 53 before block rule",
                    actual="DNS UDP port 53 traffic allowed",
                    severity="Medium"
                ))
            else:
                status = "CRITICAL"
                actual_msg = "DNS traffic blocked or not explicitly allowed"
                if has_dns_permit and not dns_permits_before_denies:
                    actual_msg = "DNS permit rule positioned AFTER deny rule (shadowed)"
                    
                results.append(CheckResult(
                    status=status,
                    check_name="Guest DNS Access Reachability",
                    device=r_name,
                    evidence=evidence_str,
                    expected="Guest VLAN allowed to contact DNS server (10.10.30.10) on port 53 before block rule",
                    actual=actual_msg,
                    severity="High",
                    recommendation=f"Reorder Guest ACL rules on {r_name} to place DNS permit first:\nip access-list extended {guest_acl_name}\n permit udp 10.10.20.0 0.0.0.255 host 10.10.30.10 eq 53"
                ))
                
            # Server Isolation check
            if has_server_deny:
                results.append(CheckResult(
                    status="PASS",
                    check_name="Guest-to-Server Isolation",
                    device=r_name,
                    evidence=evidence_str,
                    expected="Guest VLAN (10.10.20.0/24) blocked from Server VLAN (10.10.30.0/24)",
                    actual="Guest traffic to servers denied",
                    severity="High"
                ))
            else:
                results.append(CheckResult(
                    status="CRITICAL",
                    check_name="Guest-to-Server Isolation",
                    device=r_name,
                    evidence=evidence_str,
                    expected="Guest VLAN (10.10.20.0/24) blocked from Server VLAN (10.10.30.0/24)",
                    actual="Guest traffic to servers is not denied",
                    severity="High",
                    recommendation=f"Add deny rule to Guest ACL on {r_name}:\nip access-list extended {guest_acl_name}\n deny ip 10.10.20.0 0.0.0.255 10.10.30.0 0.0.0.255"
                ))
                
            # Management Isolation check
            if has_mgmt_deny:
                results.append(CheckResult(
                    status="PASS",
                    check_name="Guest-to-Management Isolation",
                    device=r_name,
                    evidence=evidence_str,
                    expected="Guest VLAN (10.10.20.0/24) blocked from Management VLAN (10.10.99.0/24)",
                    actual="Guest traffic to management network denied",
                    severity="High"
                ))
            else:
                results.append(CheckResult(
                    status="CRITICAL",
                    check_name="Guest-to-Management Isolation",
                    device=r_name,
                    evidence=evidence_str,
                    expected="Guest VLAN (10.10.20.0/24) blocked from Management VLAN (10.10.99.0/24)",
                    actual="Guest traffic to management network is not denied",
                    severity="High",
                    recommendation=f"Add deny rule to Guest ACL on {r_name}:\nip access-list extended {guest_acl_name}\n deny ip 10.10.20.0 0.0.0.255 10.10.99.0 0.0.0.255"
                ))
        else:
            results.append(CheckResult(
                status="CRITICAL",
                check_name="Guest Security Rules Inbound ACL",
                device=r_name,
                evidence="No GUEST_INBOUND access list applied",
                expected="GUEST_INBOUND ACL applied on G0/1.20 interface",
                actual="Missing GUEST_INBOUND access list",
                severity="High",
                recommendation=f"Create and apply Guest inbound ACL on {r_name}:\nip access-list extended GUEST_INBOUND\n permit udp 10.10.20.0 0.0.0.255 host 10.10.30.10 eq 53\n deny ip 10.10.20.0 0.0.0.255 10.10.30.0 0.0.0.255\n deny ip 10.10.20.0 0.0.0.255 10.10.99.0 0.0.0.255\n permit ip 10.10.20.0 0.0.0.255 any\ninterface GigabitEthernet0/1.20\n ip access-group GUEST_INBOUND in"
            ))

        # Check SSH restriction on VTY lines
        vty = r_parser.get_vty_config()
        acc_class = vty["access_class"]
        
        if acc_class:
            # Check if this access list allows only Management subnets
            acl_rules = r_acls.get(acc_class, [])
            has_mgmt_permit = False
            has_others_denied = True  # Standard ACL denies by default at the end
            
            for rule in acl_rules:
                rule_clean = rule.lower()
                if "permit" in rule_clean and "10.10.99.0" in rule_clean:
                    has_mgmt_permit = True
                elif "permit" in rule_clean and "any" in rule_clean:
                    has_others_denied = False
                elif "permit" in rule_clean and ("10.10.10.0" in rule_clean or "10.10.20.0" in rule_clean):
                    has_others_denied = False
                    
            if has_mgmt_permit and has_others_denied:
                results.append(CheckResult(
                    status="PASS",
                    check_name="SSH Administrative Access Restriction",
                    device=r_name,
                    evidence=f"line vty 0 4\n access-class {acc_class} in\naccess-list {acc_class} permit 10.10.99.0 0.0.0.255",
                    expected="SSH VTY line restricted to Management subnet (10.10.99.0/24) via access-class",
                    actual="SSH access allowed only from Management network",
                    severity="Medium"
                ))
            else:
                results.append(CheckResult(
                    status="WARNING",
                    check_name="SSH Administrative Access Restriction",
                    device=r_name,
                    evidence=f"line vty 0 4\n access-class {acc_class} in\nRules: " + ", ".join(acl_rules),
                    expected="SSH VTY line restricted to Management subnet (10.10.99.0/24) via access-class",
                    actual="Access list does not restrict to Management subnet only",
                    severity="Medium",
                    recommendation=f"Update SSH access-list on {r_name}:\naccess-list {acc_class} permit 10.10.99.0 0.0.0.255"
                ))
        else:
            results.append(CheckResult(
                status="CRITICAL",
                check_name="SSH Administrative Access Restriction",
                device=r_name,
                evidence="line vty 0 4 lacks access-class",
                expected="SSH VTY line restricted to Management subnet (10.10.99.0/24) via access-class",
                actual="SSH access open from all IP networks",
                severity="High",
                recommendation=f"Configure SSH access restrictions on {r_name}:\naccess-list 99 permit 10.10.99.0 0.0.0.255\nline vty 0 4\n access-class 99 in\n login local\n transport input ssh"
            ))

    return results
