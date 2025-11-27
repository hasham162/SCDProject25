const readline = require('readline');
const fs = require('fs');
const path = require('path');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// In-memory vault data
let vault = [];
let nextId = 1;

// Ensure backups folder exists
const backupsDir = path.join(__dirname, 'backups');
if (!fs.existsSync(backupsDir)) fs.mkdirSync(backupsDir);

// Helper functions
function createBackup() {
  const timestamp = new Date().toISOString().replace(/[:]/g, '-');
  const filePath = path.join(backupsDir, `backup_${timestamp}.json`);
  fs.writeFileSync(filePath, JSON.stringify(vault, null, 2));
  console.log(`🔹 Backup created: ${filePath}`);
}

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

  rl.question('Choose option: ', ans => {
    switch (ans.trim()) {
      case '1':
        rl.question('Enter name: ', name => {
          rl.question('Enter value: ', value => {
            vault.push({ id: nextId++, name, value, created: new Date() });
            console.log('✅ Record added successfully!');
            createBackup();
            menu();
          });
        });
        break;

      case '2':
        if (vault.length === 0) console.log('No records found.');
        else vault.forEach(r => console.log(`ID: ${r.id} | Name: ${r.name} | Value: ${r.value} | Created: ${r.created.toISOString().split('T')[0]}`));
        menu();
        break;

      case '3':
        rl.question('Enter record ID to update: ', id => {
          const record = vault.find(r => r.id === Number(id));
          if (!record) {
            console.log('❌ Record not found.');
            return menu();
          }
          rl.question('New name: ', name => {
            rl.question('New value: ', value => {
              record.name = name;
              record.value = value;
              console.log('✅ Record updated!');
              createBackup();
              menu();
            });
          });
        });
        break;

      case '4':
        rl.question('Enter record ID to delete: ', id => {
          const index = vault.findIndex(r => r.id === Number(id));
          if (index === -1) console.log('❌ Record not found.');
          else {
            vault.splice(index, 1);
            console.log('🗑️ Record deleted!');
            createBackup();
          }
          menu();
        });
        break;

      case '5': // Search Records
        rl.question('Enter search keyword: ', keyword => {
          const results = vault.filter(r =>
            r.name.toLowerCase().includes(keyword.toLowerCase()) ||
            r.id.toString() === keyword
          );
          if (results.length === 0) console.log('No records found.');
          else {
            console.log(`Found ${results.length} matching record(s):`);
            results.forEach(r => console.log(`ID: ${r.id} | Name: ${r.name} | Value: ${r.value} | Created: ${r.created.toISOString().split('T')[0]}`));
          }
          menu();
        });
        break;

      case '6': // Sort Records
        rl.question('Choose field to sort by (Name/Created): ', field => {
          field = field.toLowerCase();
          rl.question('Choose order (Ascending/Descending): ', order => {
            order = order.toLowerCase();
            const sorted = [...vault];
            if (field === 'name') sorted.sort((a, b) => a.name.localeCompare(b.name));
            else if (field === 'created') sorted.sort((a, b) => new Date(a.created) - new Date(b.created));
            if (order === 'descending') sorted.reverse();
            console.log('Sorted Records:');
            sorted.forEach(r => console.log(`ID: ${r.id} | Name: ${r.name} | Value: ${r.value} | Created: ${r.created.toISOString().split('T')[0]}`));
            menu();
          });
        });
        break;

      case '7': // Export Data
        const exportPath = path.join(__dirname, 'export.txt');
        const header = `Export Date: ${new Date().toLocaleString()}\nTotal Records: ${vault.length}\nFile: export.txt\n-------------------------\n`;
        const body = vault.map(r => `ID: ${r.id} | Name: ${r.name} | Value: ${r.value} | Created: ${r.created.toISOString().split('T')[0]}`).join('\n');
        fs.writeFileSync(exportPath, header + body);
        console.log('📄 Data exported successfully to export.txt.');
        menu();
        break;

      case '8': // Vault Statistics
        if (vault.length === 0) {
          console.log('No records to display statistics.');
          menu();
          break;
        }
        const lastModified = new Date(Math.max(...vault.map(r => r.created)));
        const longestName = vault.reduce((a, b) => a.name.length >= b.name.length ? a : b);
        const earliest = new Date(Math.min(...vault.map(r => r.created)));
        const latest = new Date(Math.max(...vault.map(r => r.created)));
        console.log(`
Vault Statistics:
--------------------------
Total Records: ${vault.length}
Last Modified: ${lastModified.toISOString().split('T').join(' ').split('.')[0]}
Longest Name: ${longestName.name} (${longestName.name.length} characters)
Earliest Record: ${earliest.toISOString().split('T')[0]}
Latest Record: ${latest.toISOString().split('T')[0]}
        `);
        menu();
        break;

      case '9':
        console.log('👋 Exiting NodeVault...');
        rl.close();
        break;

      default:
        console.log('Invalid option.');
        menu();
    }
  });
}

// Start menu
menu();
