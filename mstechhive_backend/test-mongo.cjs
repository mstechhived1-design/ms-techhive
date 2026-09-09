const mongoose = require('mongoose');

const uri1 = 'mongodb://mstechhived1_db_user:mlPSb23jkaqOeCcy@ac-7oqbqal-shard-00-00.khvfbyb.mongodb.net:27017,ac-7oqbqal-shard-00-01.khvfbyb.mongodb.net:27017,ac-7oqbqal-shard-00-02.khvfbyb.mongodb.net:27017/mstechhive?ssl=true&authSource=admin&replicaSet=atlas-rbq87e-shard-0&appName=Cluster0';
const uri2 = 'mongodb://mstechhived1_db_user:SzRJABSEuSpVO4Et@ac-u5obmgc-shard-00-00.jferk7l.mongodb.net:27017,ac-u5obmgc-shard-00-01.jferk7l.mongodb.net:27017,ac-u5obmgc-shard-00-02.jferk7l.mongodb.net:27017/office_invoice?ssl=true&authSource=admin&replicaSet=atlas-ao8tf1-shard-0&retryWrites=true&w=majority';

async function testConnection(name, uri) {
  try {
    console.log(`Testing ${name}...`);
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    console.log(`✅ ${name} connected successfully!`);
    await mongoose.disconnect();
  } catch (error) {
    console.error(`❌ ${name} failed:`, error.message);
  }
}

async function run() {
  await testConnection('Old mstechhive (NON-SRV)', uri1);
  await testConnection('New office_invoice (NON-SRV)', uri2);
  process.exit(0);
}

run();
