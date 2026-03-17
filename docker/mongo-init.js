// MongoDB initialization for Voya Carpool
db = db.getSiblingDB('voya_db');

db.createCollection('employees');
db.employees.createIndex({ empId: 1 }, { unique: true });
db.employees.createIndex({ email: 1 }, { unique: true });

db.createCollection('rides');
db.rides.createIndex({ offeredBy: 1 });
db.rides.createIndex({ status: 1 });
db.rides.createIndex({ 'route.from': 1, 'route.to': 1 });
db.rides.createIndex({ departureTime: 1 });

print('MongoDB voya_db initialized successfully');
