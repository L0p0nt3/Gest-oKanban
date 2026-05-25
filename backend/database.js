/* database.js — NeDB datastore (pure JavaScript, no compilation needed) */

const Datastore = require('nedb-promises');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');

// ============================================================
// Create persistent datastores
// ============================================================
const boards  = Datastore.create({ filename: path.join(DATA_DIR, 'boards.db'),  autoload: true });
const columns = Datastore.create({ filename: path.join(DATA_DIR, 'columns.db'), autoload: true });
const tasks   = Datastore.create({ filename: path.join(DATA_DIR, 'tasks.db'),   autoload: true });

async function seedIfEmpty() {}

module.exports = { boards, columns, tasks, seedIfEmpty };
