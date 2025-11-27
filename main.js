require('dotenv').config();
const readline = require('readline');
const { MongoClient, ObjectId } = require('mongodb');
const fs = require('fs');
const path = require('path');
const { logEvent } = require('./events/logger');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// MongoDB setup
const uri = process.env.MONGO_URI;
const client = new MongoClient(uri);
let collection;

// Initialize MongoDB connection
async function initDB() {
  try {
    await client.connect();
    const db = client.db('nodevault');
    collection = db.collection('records');
  } catch (err) {
    console.error('MongoDB connection failed:', err);
    process.exit(1);
  }
}

// Backup helper
function createBackup(records) {
  const backupsDir = path.join(__dirname, 'backups');
  if (!fs.existsSync(backupsDir)) fs.mkdirSync(backupsDir);
  const filename = `backup_${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
  fs.writeFileSync(path.join(backupsDir, filename), JSON.stringify(records, null, 2));
  console.log(`✅ Backup created: ${filename}`);
}

// Menu functions
async function addRecord() {
  rl.question('Enter name: ', async name => {
    rl.question('Enter value: ', async value => {
      const record = { name, value, createdAt: new Date() };
      await collection.insertOne(record);
      console.log('✅ Record added successfully!');
      logEvent('Record added', record);
      const allRecords = await collection.find().toArray();
      createBackup(allRecords);
      menu();
    });
  });
}

async function listRecords() {
  const records = await collection.find().toArray();
  if (records.length === 0) console.log('No records found.');
  else records.forEach(r => console.log(`ID: ${r._id} | Name: ${r.name} | Value: ${r.value} | Created: ${r.createdAt.toISOString().split('T')[0]}`));
  menu();
}

async function updateRecord() {
  rl.question('Enter record ID to update: ', async id => {
    rl.question('New name: ', async name => {
      rl.question('New value: ', async value => {
        const result = await collection.updateOne({ _id: new ObjectId(id) }, { $set: { name, value } });
        console.log(result.matchedCount ? '✅ Record updated!' : '❌ Record not found.');
        const allRecords = await collection.find().toArray();
        createBackup(allRecords);
        menu();
      });
    });
  });
}

async function deleteRecord() {
  rl.question('Enter record ID to delete: ', async id => {
    const result = await collection.deleteOne({ _id: new ObjectId(id) });
    console.log(result.deletedCount ? '🗑️ Record deleted!' : '❌ Record not found.');
    const allRecords = await collection.find().toArray();
    createBackup(allRecords);
    menu();
  });
}

async function searchRecords() {
  rl.question('Enter search keyword: ', async keyword => {
    const regex = new RegExp(keyword, 'i'); // case-insensitive
    const records = await collection.find({ $or: [{ name: regex }, { _id: regex }] }).toArray();
    if (records.length === 0) console.log('No records found.');
    else {
      console.log(`Found ${records.length} matching record(s):`);
      records.forEach(r => console.log(`ID: ${r._id} | Name: ${r.name} | Value: ${r.value} | Created: ${r.createdAt.toISOString().split('T')[0]}`));
    }
    menu();
  });
}

async function sortRecords() {
  rl.question('Choose field to sort by (name/createdAt): ', async field => {
    rl.question('Choose order (asc/desc): ', async order => {
      const sortObj = {};
      sortObj[field] = order.toLowerCase() === 'asc' ? 1 : -1;
      const records = await collection.find().sort(sortObj).toArray();
      console.log('Sorted Records:');
      records.forEach(r => console.log(`ID: ${r._id} | Name: ${r.name} | Value: ${r.value} | Created: ${r.createdAt.toISOString().split('T')[0]}`));
      menu();
    });
  });
}

async function exportData() {
  const records = await collection.find().toArray();
  const exportPath = path.join(__dirname, 'export.txt');
  const header = `Exported at: ${new Date().toISOString()}\nTotal Records: ${records.length}\n\n`;
  const content = records.map(r => `ID: ${r._id} | Name: ${r.name} | Value: ${r.value} | Created: ${r.createdAt.toISOString().split('T')[0]}`).join('\n');
  fs.writeFileSync(exportPath, header + content);
  console.log(`✅ Data exported successfully to ${exportPath}`);
  menu();
}

async function viewStats() {
  const records = await collection.find().toArray();
  if (records.length === 0) {
    console.log('No records available.');
  } else {
    const lastModified = records.reduce((a, b) => a.createdAt > b.createdAt ? a : b).createdAt;
    const longestName = records.reduce((a, b) => a.name.length > b.name.length ? a : b);
    const dates = records.map(r => r.createdAt);
    const earliest = new Date(Math.min(...dates));
    const latest = new Date(Math.max(...dates));
    console.log(`Vault Statistics:
--------------------------
Total Records: ${records.length}
Last Modified: ${lastModified.toISOString()}
Longest Name: ${longestName.name} (${longestName.name.length} characters)
Earliest Record: ${earliest.toISOString().split('T')[0]}
Latest Record: ${latest.toISOString().split('T')[0]}
`);
  }
  menu();
}

// Main menu
function menu() {
  console.log(`
===== NodeVault =====
1. Add Record
2. List Records
3. Update Record
4. Delete Record
5. Search Records
6. Sort Records
7. Export Data
8. View Vault Statistics
9. Exit
=====================
  `);

  rl.question('Choose option: ', async ans => {
    switch (ans.trim()) {
      case '1': await addRecord(); break;
      case '2': await listRecords(); break;
      case '3': await updateRecord(); break;
      case '4': await deleteRecord(); break;
      case '5': await searchRecords(); break;
      case '6': await sortRecords(); break;
      case '7': await exportData(); break;
      case '8': await viewStats(); break;
      case '9': console.log('👋 Exiting NodeVault...'); rl.close(); await client.close(); break;
      default: console.log('Invalid option.'); menu(); break;
    }
  });
}

// Initialize app
(async () => {
  await initDB();
  menu();
})();

