const Datastore = require('nedb-promises');
const path = require('path');
const fs = require('fs');

const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const boards  = Datastore.create({ filename: path.join(DATA_DIR, 'boards.db'),  autoload: true });
const columns = Datastore.create({ filename: path.join(DATA_DIR, 'columns.db'), autoload: true });
const tasks   = Datastore.create({ filename: path.join(DATA_DIR, 'tasks.db'),   autoload: true });

module.exports = { boards, columns, tasks };
