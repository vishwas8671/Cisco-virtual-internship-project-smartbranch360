# SmartBranch 360 — Secure Branch Network Assurance & Troubleshooting Platform

**Secure. Observe. Diagnose. Assure.**

SmartBranch 360 is an enterprise-grade Network Operations Center (NOC) and automated network assurance platform built for the **Cisco Virtual Internship 2026** submission. It imports Cisco IOS configurations, validates them against a YAML-defined baseline network specification, diagnoses configuration drifts/faults, provides interactive remediation scripts, and exports comprehensive compliance audit reports.



---

## 1. System Architecture

```
                    +------------------------------------+
                    |        React 18 Frontend           |
                    |   (Vite, TypeScript, Tailwind)     |
                    +-----------------+------------------+
                                      |
                                      | HTTP REST APIs
                                      v
                    +-----------------+------------------+
                    |        FastAPI Backend             |
                    |           (Python 3)               |
                    +--------+------------------+--------+
                             |                  |
              SQLAlchemy ORM |                  | Parses Cisco CFG
                             v                  v
                    +--------+--------+  +------+----------------+
                    | SQLite Database |  |  Assurance Validator  |
                    | (State/History) |  |   & Regex Engine      |
                    +-----------------+  +-----------------------+
```

* **Frontend**: React + TypeScript + Vite, utilizing **React Flow** for dynamic topology mapping, **Recharts** for historical health tracking, and **Lucide Icons** for semantic visual statuses.
* **Backend**: FastAPI + SQLAlchemy, managing the active network configuration state and logging remediation logs.
* **Assurance Engine**: A Python regular-expression-based parsing engine that validates actual Cisco CLI configurations against expected standards.
* **Fault Injection Lab**: Simulates configuration errors (gateway errors, missing trunk VLANs, DHCP failures, ACL blocks, NAT errors) to demonstrate automated troubleshooting and self-healing.

---

## 2. Core Features

1. **Operations Dashboard**: View overall network health score (proportional calculation), device summaries, VLAN configurations, and security matrices.
2. **Interactive Live Topology Map**: Visualize links with animated traffic flows, select infrastructure nodes (R1, SW1, SW2, AP1, Server) to inspect interfaces, and read running config files directly in the drawer.
3. **YAML requirements viewer**: Inspect base configurations parsed from `smartbranch360.yaml`.
4. **Configuration Validation Scan**: Run audits to check subinterfaces, encapsulation tags, VLAN pools, and access lists.
5. **Guided Troubleshooting Lab**: Inject 5 live faults, examine root cause analysis reports, view remediation commands, and apply self-healing fixes.
6. **Audit Report Exporter**: Print-ready styled layouts (save as PDF via browser print) or export audit histories as JSON files.
7. **Command Search Center**: Hit `Ctrl + K` to search and jump to pages or trigger system actions.
8. **Dark/Light Mode**: Persisted dark theme for network operational centers.

---

## 3. Network Addressing & VLAN Schema

| VLAN | VLAN Name | Subnet Range | Gateway | DHCP Range | Primary DNS | Security Policy |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **10** | Employee | `10.10.10.0/24` | `10.10.10.1` | `10.10.10.50 - .200` | `10.10.30.10` | Allow Server access, Allow Internet access, Block SSH to devices |
| **20** | Guest | `10.10.20.0/24` | `10.10.20.1` | `10.10.20.50 - .200` | `10.10.30.10` | Allow Internet access, Deny Server access, Deny Management subnet |
| **30** | Server | `10.10.30.0/24` | `10.10.30.1` | Static IPs | `10.10.30.10` | Allow Employee access, Block Guest access, Allow DNS (UDP 53) |
| **99** | Management | `10.10.99.0/24` | `10.10.99.1` | Static IPs | `10.10.30.10` | SSH management allowed to Router & Switches; others blocked |

---

## 4. How to Run the Project Locally

* Project Live Link : https://smartbranch360.onrender.com/dashboard
* Project Github Repository : https://github.com/vishwas8671/Cisco-virtual-internship-project-smartbranch360

### Prerequisites
* Python 3.10+
* Node.js 18+ and npm

### Step 1: Run the Backend API
1. Navigate to the backend directory:
   ```powershell
   cd backend
   ```
2. Create and activate a virtual environment:
   ```powershell
   python -m venv venv
   # On Windows:
   .\venv\Scripts\Activate.ps1
   # On Linux/macOS:
   source venv/bin/activate
   ```
3. Install dependencies:
   ```powershell
   pip install -r requirements.txt
   ```
4. Start the FastAPI development server:
   ```powershell
   python -m uvicorn app.main:app --reload --port 8000
   ```
   *The backend will run on [http://localhost:8000](http://localhost:8000) and initialize the SQLite database `smartbranch360.db` with seeded configuration files.*

### Step 2: Run the Frontend
1. Navigate to the frontend directory:
   ```powershell
   cd frontend
   ```
2. Install npm dependencies:
   ```powershell
   npm install
   ```
3. Start the Vite development server:
   ```powershell
   npm run dev
   ```
   *Open [http://localhost:5173](http://localhost:5173) in your browser.*

### Step 3: Run Backend Tests
To run the assurance engine unit tests:
```powershell
cd backend
$env:PYTHONPATH="."
python -m pytest
```

---

## Project Resources

### Cisco Packet Tracer Solution
The complete Cisco Packet Tracer network implementation is provided in:

`Cisco_SmartBranch360.pkt`

* [Download Cisco Packet Tracer File](./Cisco_SmartBranch360.pkt)

It contains the configured network topology, VLANs, trunking, router-on-a-stick configuration, DHCP configuration, and connected network devices.

### Industry Problem Statement – Summary
The project summary document is available here:

`Industry_Problem_Summary.pdf`

* [View Project Summary](./Industry_Problem_Summary.pdf)

### Live Application
[SmartBranch 360 Dashboard](https://smartbranch360.onrender.com/dashboard)

### Source Code
The source code for the frontend and backend is included in this submission package.

### GitHub Repository
[SmartBranch 360 – GitHub](https://github.com/vishwas8671/Cisco-virtual-internship-project-smartbranch360)




## 5. Cisco Packet Tracer Integration Guide

Because the submission requires a Packet Tracer `.pkt` file, this web application mirrors the exact configurations to deploy in your Cisco topology. Below are the configurations to apply on the simulated devices.

### A. Router-R1 Configuration (ROAS & Services)
```ios
hostname Router-R1
!
! DHCP Pools Setup
ip dhcp excluded-address 10.10.10.1 10.10.10.49
ip dhcp excluded-address 10.10.20.1 10.10.20.49
!
ip dhcp pool EMPLOYEE_POOL
 network 10.10.10.0 255.255.255.0
 default-router 10.10.10.1
 dns-server 10.10.30.10
!
ip dhcp pool GUEST_POOL
 network 10.10.20.0 255.255.255.0
 default-router 10.10.20.1
 dns-server 10.10.30.10
!
! WAN NAT Interface
interface GigabitEthernet0/0
 description WAN-Gateway
 ip address 203.0.113.2 255.255.255.252
 ip nat outside
 no shutdown
!
! LAN Subinterfaces (Router on a Stick)
interface GigabitEthernet0/1
 description LAN-Trunk-to-SW1
 no ip address
 no shutdown
!
interface GigabitEthernet0/1.10
 description Employee-VLAN
 encapsulation dot1Q 10
 ip address 10.10.10.1 255.255.255.0
 ip nat inside
 ip access-group EMPLOYEE_INBOUND in
!
interface GigabitEthernet0/1.20
 description Guest-VLAN
 encapsulation dot1Q 20
 ip address 10.10.20.1 255.255.255.0
 ip nat inside
 ip access-group GUEST_INBOUND in
!
interface GigabitEthernet0/1.30
 description Server-VLAN
 encapsulation dot1Q 30
 ip address 10.10.30.1 255.255.255.0
 ip nat inside
!
interface GigabitEthernet0/1.99
 description Management-VLAN
 encapsulation dot1Q 99
 ip address 10.10.99.1 255.255.255.0
!
! NAT Overload Setup
ip nat inside source list 101 interface GigabitEthernet0/0 overload
ip route 0.0.0.0 0.0.0.0 203.0.113.1
!
access-list 101 permit ip 10.10.10.0 0.0.0.255 any
access-list 101 permit ip 10.10.20.0 0.0.0.255 any
access-list 101 permit ip 10.10.30.0 0.0.0.255 any
!
! Security extended Access Control Lists
ip access-list extended GUEST_INBOUND
 permit udp 10.10.20.0 0.0.0.255 host 10.10.30.10 eq 53
 deny ip 10.10.20.0 0.0.0.255 10.10.30.0 0.0.0.255
 deny ip 10.10.20.0 0.0.0.255 10.10.99.0 0.0.0.255
 permit ip 10.10.20.0 0.0.0.255 any
!
ip access-list extended EMPLOYEE_INBOUND
 permit ip 10.10.10.0 0.0.0.255 any
!
! Management SSH Access Restrictions
ip access-list standard SSH_ACCESS
 permit 10.10.99.0 0.0.0.255
 deny any
!
line vty 0 4
 access-class SSH_ACCESS in
 login local
 transport input ssh
```

### B. Switch-SW1 Configuration (Core Trunk Switch)
```ios
hostname Switch-SW1
!
vlan 10
 name Employee
vlan 20
 name Guest
vlan 30
 name Server
vlan 99
 name Management
!
interface GigabitEthernet0/1
 description Trunk-to-Router-R1
 switchport mode trunk
 switchport trunk allowed vlan 10,20,30,99
!
interface GigabitEthernet0/2
 description Trunk-to-Switch-SW2
 switchport mode trunk
 switchport trunk allowed vlan 10,20,30,99
!
interface FastEthernet0/10
 description Link-to-Server-SRV1
 switchport mode access
 switchport access vlan 30
 spanning-tree portfast
!
interface Vlan99
 description Management-SVI
 ip address 10.10.99.2 255.255.255.0
 no shutdown
!
ip default-gateway 10.10.99.1
```

### C. Switch-SW2 Configuration (Access Switch)
```ios
hostname Switch-SW2
!
vlan 10
 name Employee
vlan 20
 name Guest
vlan 30
 name Server
vlan 99
 name Management
!
interface GigabitEthernet0/2
 description Trunk-to-Switch-SW1
 switchport mode trunk
 switchport trunk allowed vlan 10,20,30,99
!
interface FastEthernet0/1
 description Employee-PC1
 switchport mode access
 switchport access vlan 10
 spanning-tree portfast
!
interface FastEthernet0/4
 description Wireless-AP-AP1
 switchport mode access
 switchport access vlan 20
 spanning-tree portfast
!
interface FastEthernet0/8
 description Management-PC
 switchport mode access
 switchport access vlan 99
 spanning-tree portfast
!
interface Vlan99
 description Management-SVI
 ip address 10.10.99.3 255.255.255.0
 no shutdown
!
ip default-gateway 10.10.99.1
```

---

## 6. Verification and Troubleshooting Commands (Physical PT)

### 1. Test Gateway & Inter-VLAN Reachability
From `EMP-PC01` (10.10.10.50):
```bash
ping 10.10.10.1   # Ping local subinterface gateway (Success)
ping 10.10.30.10  # Ping server (Success)
ping 10.10.20.50  # Ping guest PC (Success)
```

### 2. Verify Security Policy Isolation
From `GUEST-PC01` (10.10.20.50):
```bash
ping 8.8.8.8      # Ping internet address (Success - NAT Overload active)
ping 10.10.30.10  # Ping server (Fail - Blocked by GUEST_INBOUND ACL)
ping 10.10.99.2   # Ping management Switch (Fail - Blocked by GUEST_INBOUND ACL)
nslookup google.com 10.10.30.10 # DNS query (Success - permitted by UDP 53 rule)
```

### 3. Verify SSH Management Restrictions
From `EMP-PC01` (10.10.10.50):
```bash
ssh -l admin 10.10.99.1 # SSH to Router (Fail - blocked by SSH_ACCESS list)
```
From `MGMT-PC` (10.10.99.50):
```bash
ssh -l admin 10.10.99.1 # SSH to Router (Success - permitted by SSH_ACCESS list)
```

---

## 7. Interactive Presentation Demo Sequence

Use the following sequence to demonstrate the tool to a reviewer in **5 minutes**:

1. **Dashboard Start**: 
   * Open the app. Point out the **Operations Dashboard** displaying a healthy score (**100/100**), 5 online devices, and 4 functional VLANs. Show the historical run graph.
2. **Interactive Topology**: 
   * Navigate to **Live Topology**. Show the animated traffic indicators showing WAN and LAN packets flowing. Click **Router-R1** and select **View Running Configuration** to show the parsed Cisco IOS code.
3. **Requirement Mapping**:
   * Navigate to **YAML Requirements**. Point out how the specifications are mapped in a clean, human-readable layout, and show the baseline schema.
4. **Assurance Scan**:
   * Open **Assurance Scan**. Click **Run Compliance Scan** to run the Python audits. Show how the engine lists passes for gateways, subnets, trunks, NAT, and SSH line access-classes.
5. **Injecting Fault**:
   * Navigate to **Fault Lab**. Select **Fault 2 — Missing VLAN on Trunk**. Show the symptom (Guests disconnected) and root cause (VLAN 20 missing from trunk uplink).
   * Click **Inject Fault**.
6. **Outage Diagnostics**:
   * The UI will notify you of the fault. Go to the **Dashboard** and note the score dropped to **83/100** and VLAN 20 shows a red "Critical" warning.
   * Go to **Live Topology**. Note the link between SW1 and SW2 turned red and traffic lines stopped animating.
   * Go to **Assurance Scan**. Notice the validation fails for the allowed VLAN trunk check. Expand the failure card, show the actual configurations (`allowed vlan 10,30,99`), and point out the **remediation CLI script** recommended.
7. **Applying Healing Fix**:
   * Return to **Fault Lab**. On the active card, click **Apply Fix**.
   * The platform heals the configurations. Go back to **Assurance Scan** or **Dashboard** to see the score return to **100/100** and all checks turn green!
8. **Export Audit Reports**:
   * Go to **Validation Reports**. Click **Print / Save PDF** to show the clean, print-ready document, or click **Download JSON** to export the verification schemas.
