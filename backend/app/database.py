import os
import json
from datetime import datetime
from sqlalchemy import create_engine, Column, Integer, String, Text, DateTime
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

DB_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "smartbranch360.db"))
DATABASE_URL = f"sqlite:///{DB_PATH}"

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class NetworkConfig(Base):
    __tablename__ = "network_configs"
    device_id = Column(String(50), primary_key=True)
    device_name = Column(String(100), nullable=False)
    config_content = Column(Text, nullable=False)

class SystemState(Base):
    __tablename__ = "system_states"
    key = Column(String(100), primary_key=True)
    value = Column(String(200), nullable=False)

class ValidationHistory(Base):
    __tablename__ = "validation_history"
    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    score = Column(Integer, nullable=False)
    total_checks = Column(Integer, nullable=False)
    passed_checks = Column(Integer, nullable=False)
    failed_checks = Column(Integer, nullable=False)
    warnings = Column(Integer, nullable=False)
    results_json = Column(Text, nullable=False)  # Serialized JSON list of check details

class TroubleshootingLog(Base):
    __tablename__ = "troubleshooting_logs"
    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    fault_id = Column(Integer, nullable=False)
    fault_name = Column(String(150), nullable=False)
    action = Column(String(50), nullable=False)  # 'INJECTED' or 'RESOLVED'

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def init_db():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    
    # Check if we need to seed the system state
    fault_state = db.query(SystemState).filter(SystemState.key == "active_fault").first()
    if not fault_state:
        db.add(SystemState(key="active_fault", value="0"))
        db.commit()

    # Check if we need to seed the base configurations
    configs_count = db.query(NetworkConfig).count()
    if configs_count == 0:
        base_dir = os.path.dirname(__file__)
        devices = {
            "R1": ("Router-R1", "R1.cfg"),
            "SW1": ("Switch-SW1", "SW1.cfg"),
            "SW2": ("Switch-SW2", "SW2.cfg"),
        }
        for dev_id, (dev_name, filename) in devices.items():
            cfg_path = os.path.join(base_dir, "data", "cisco_configs", filename)
            if os.path.exists(cfg_path):
                with open(cfg_path, "r") as f:
                    content = f.read()
                db.add(NetworkConfig(device_id=dev_id, device_name=dev_name, config_content=content))
        db.commit()
    db.close()
