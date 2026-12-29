class DexieDBManager {
 constructor() {
  this.dbCache = new Map();
  this.versionCache = new Map();
  this.versionStorageKey = "my1_in_indexedDBs_ver";
  this.operationQueue = new Map(); // Queue for each database
  this.maxRetries = 3; // Maximum retry attempts for locked DB
  this.retryDelay = 100; // Initial delay between retries in ms
  // Canonical built-in table schemas: primary key only, no secondary indexes.
  // Primary key convention: every table uses auto-increment 'a' except table
  // 'be', which uses 'ea'. A primary-key override can be supplied via
  // window.my1xiPrimaryKeys = { tableName: "columnName" } or by calling
  // dbDexieManager.setPrimaryKeyOverride(tableName, columnName).
  this.tableSchemas = {
   b: "++a",
   be: "++ea",
   i: "++a",
   p: "++a",
   c: "++a",
   li: "++a",
   l1: "++a",
   fn38: "++a",
   fn42: "++a",
   at: "++a",
   fn44: "++a",
   r: "++a",
   s: "++a",
   t: "++a",
   m: "++a",
   g: "++a",
   ba: "++a",
   l2: "++a",
   f: "++a",
   mr: "++a",
   ma: "++a"
  };
  this.primaryKeyOverrides = { be: "ea" };
 }
 // IndexedDB schemas are primary-key only. Drop any secondary index clauses,
 // unique markers and spacing so no schema source can reintroduce indexes.
 normalizeSchemaIx(ix) {
  const raw = String(ix == null ? "++a" : ix).trim();
  const first = raw.split(",")[0] || "";
  let pk = first.replace(/&/g, "").trim();
  if (!pk) pk = "++a";
  if (/^\+/.test(pk)) pk = "++" + pk.replace(/^\+*/, "");
  return pk || "++a";
 }
 getPrimaryKeyForTable(tableKey) {
  const key = String(tableKey == null ? "" : tableKey);
  const baseKey = key.includes("~") ? key.split("~")[0] : key;
  if (this.primaryKeyOverrides && this.primaryKeyOverrides[baseKey]) {
   return String(this.primaryKeyOverrides[baseKey]).replace(/^[+*&]+/, "");
  }
  if (typeof window !== "undefined" && window.my1xiPrimaryKeys && window.my1xiPrimaryKeys[baseKey]) {
   return String(window.my1xiPrimaryKeys[baseKey]).replace(/^[+*&]+/, "");
  }
  return baseKey === "be" ? "ea" : "a";
 }
 setPrimaryKeyOverride(tableKey, columnName) {
  const key = String(tableKey == null ? "" : tableKey);
  const col = String(columnName == null ? "" : columnName).replace(/^[+*&]+/, "").trim();
  if (!key || !col) return;
  if (!this.primaryKeyOverrides) this.primaryKeyOverrides = {};
  this.primaryKeyOverrides[key] = col;
 }
 // Table creation never reads my1xi.da, window.my1xiTableSchemas, or a stored
 // secondary-index schema. Every table is primary-key only.
 getDefaultTableSchema(tableKey) {
  const key = String(tableKey == null ? "" : tableKey);
  const baseKey = key.includes("~") ? key.split("~")[0] : key;
  return "++" + this.getPrimaryKeyForTable(baseKey);
 }
 storageGet(key) {
  try {
   return typeof localStorage !== "undefined" ? localStorage.getItem(key) : null;
  } catch (e) {
   return null;
  }
 }
 storageSet(key, value) {
  try {
   if (typeof localStorage !== "undefined") localStorage.setItem(key, value);
  } catch (e) { }
 }
 readStoredSchemas() {
  let stored = [];
  try {
   stored = JSON.parse(this.storageGet("my1_in_indexedDBs") || "[]") || [];
  } catch (e) {
   stored = [];
  }
  if (!Array.isArray(stored)) stored = [];
  let changed = false;
  stored = stored.map(s => {
   if (!s || typeof s !== "object") return s;
   const ix = this.normalizeSchemaIx(s.ix);
   if (ix !== s.ix) {
    changed = true;
    return { ...s, ix };
   }
   return s;
  });
  if (changed) {
   this.storageSet("my1_in_indexedDBs", JSON.stringify(stored));
  }
  return stored;
 }
 getPersistedVersion(dbName) {
  try {
   const store = JSON.parse(this.storageGet(this.versionStorageKey) || "{}");
   return parseInt(store[dbName], 10) || 0;
  } catch (e) {
   return 0;
  }
 }
 setPersistedVersion(dbName, version) {
  try {
   const store = JSON.parse(this.storageGet(this.versionStorageKey) || "{}");
   store[dbName] = version;
   this.storageSet(this.versionStorageKey, JSON.stringify(store));
  } catch (e) {
   console.warn("Failed to persist version for " + dbName, e);
  }
 }
 // Helper method to queue operations
 async queueOperation(dbName, operation) {
  if (!this.operationQueue.has(dbName)) {
   this.operationQueue.set(dbName, Promise.resolve());
  }

  const queue = this.operationQueue.get(dbName);
  const result = queue.then(() => operation());
  this.operationQueue.set(dbName, result.catch(() => { }));
  return result;
 }
 normalizeMatchFields(fields) {
  if (!fields) return [];
  const list = Array.isArray(fields) ? fields : String(fields).split(",");
  return list.map(field => String(field).trim()).filter(Boolean);
 }
 matchFieldValue(value, field) {
  if (field === "lec" && (value === undefined || value === null || value === "")) return "0";
  if (value === undefined || value === null) return "";
  return String(value);
 }
 getTablePrimaryKeyName(table, fallback = "a") {
  try {
   const keyPath = table && table.schema && table.schema.primKey
    ? table.schema.primKey.keyPath
    : null;
   if (Array.isArray(keyPath)) return keyPath.join("+");
   return keyPath || fallback;
  } catch (e) {
   return fallback;
  }
 }
 matchesFields(row, record, fields) {
  return fields.every(field =>
   this.matchFieldValue(row ? row[field] : "", field) === this.matchFieldValue(record[field], field)
  );
 }
 async insertToDexie(dbName, tableName, jsonArray, fewColumns = false, compoundIndexFields = null) {
  return this.queueOperation(dbName, async () => {
   for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
    try {
     const db = await this.ensureDbOpen(dbName);
     if (!db) throw new Error("Database not initialized");

     const cleanTableName = this.getActualTableName(tableName);
     const table = db.table(cleanTableName);
     if (!table) throw new Error(`Table ${cleanTableName} not found`);

     const records = Array.isArray(jsonArray) ? jsonArray : [jsonArray];
     const matchFields = this.normalizeMatchFields(compoundIndexFields);

     if (fewColumns && matchFields.length > 0) {
      // Partial updates: match by the payload's identifying fields in memory.
      // No secondary index is required or used.
      const primKeyName = this.getTablePrimaryKeyName(table);
      let existingRows = null;
      const loadRows = async () => {
       if (existingRows === null) existingRows = await table.toArray();
       return existingRows;
      };

      for (const record of records) {
       if (!record || typeof record !== "object") {
        throw new Error("Invalid record for partial update");
       }

       if (matchFields.length === 1 && matchFields[0] === primKeyName) {
        const key = record[primKeyName];
        if (key === undefined || key === null || key === "") {
         throw new Error(`Missing match field: ${primKeyName}`);
        }
        const existing = await table.get(key);
        if (existing) {
         await table.put({ ...existing, ...record, [primKeyName]: existing[primKeyName] });
        } else {
         await table.put(record);
        }
        continue;
       }

       for (const field of matchFields) {
        if (record[field] === undefined) {
         throw new Error(`Missing match field: ${field}`);
        }
       }

       const rows = await loadRows();
       const existing = rows.find(row => this.matchesFields(row, record, matchFields));
       if (existing) {
        const merged = { ...existing, ...record, [primKeyName]: existing[primKeyName] };
        await table.put(merged);
        const rowIndex = rows.indexOf(existing);
        if (rowIndex >= 0) rows[rowIndex] = merged;
       } else {
        const newRecord = { ...record };
        if (newRecord[primKeyName] === undefined || newRecord[primKeyName] === null) {
         delete newRecord[primKeyName];
        }
        const addedKey = await table.add(newRecord);
        rows.push({ ...newRecord, [primKeyName]: addedKey });
       }
      }
     } else {
      // For full records or simple cases, use bulkPut
      await table.bulkPut(records);
     }

     return { success: true, count: records.length };
    } catch (error) {
     if (error.message.includes('locked') && attempt < this.maxRetries) {
      await new Promise(resolve =>
       setTimeout(resolve, this.retryDelay * attempt));
      continue;
     }
     console.error("Insert failed:", error);
     return { success: false, error: error.message };
    }
   }
  });
 }
 buildSchemaFromRawStore(store) {
  const toSchemaName = keyPath => {
   if (Array.isArray(keyPath)) return "[" + keyPath.join("+") + "]";
   return keyPath ? String(keyPath) : "";
  };
  const keyName = toSchemaName(store.keyPath);
  if (store.autoIncrement && keyName) return "++" + keyName;
  if (keyName) return keyName;
  return "++a";
 }
 async getRawDbInfo(dbName) {
  if (typeof indexedDB === "undefined") return null;
  return new Promise(resolve => {
   let settled = false;
   let request;
   try {
    request = indexedDB.open(dbName);
   } catch (e) {
    resolve(null);
    return;
   }
   request.onupgradeneeded = function () {
    // Brand-new database; resulting info has no object stores.
   };
   request.onsuccess = function () {
    if (settled) return;
    settled = true;
    const db = request.result;
    const info = { version: db.version, stores: [] };
    const storeNames = Array.from(db.objectStoreNames || []);
    if (!storeNames.length) {
     try { db.close(); } catch (e) { }
     resolve(info);
     return;
    }
    try {
     const tx = db.transaction(storeNames, "readonly");
     storeNames.forEach(name => {
      const store = tx.objectStore(name);
      const indexes = [];
      Array.from(store.indexNames || []).forEach(idxName => {
       const idx = store.index(idxName);
       indexes.push({
        name: idx.name,
        keyPath: idx.keyPath,
        unique: !!idx.unique,
        multiEntry: !!idx.multiEntry
       });
      });
      info.stores.push({
       name: name,
       keyPath: store.keyPath,
       autoIncrement: !!store.autoIncrement,
       indexes: indexes
      });
     });
     tx.oncomplete = () => { try { db.close(); } catch (e) { } resolve(info); };
     tx.onerror = () => { try { db.close(); } catch (e) { } resolve(info); };
     tx.onabort = () => { try { db.close(); } catch (e) { } resolve(info); };
    } catch (e) {
     try { db.close(); } catch (closeError) { }
     resolve(info);
    }
   };
   request.onerror = function () {
    if (settled) return;
    settled = true;
    resolve(null);
   };
   request.onblocked = function () {
    if (settled) return;
    settled = true;
    resolve(null);
   };
  });
 }
 // One-time migration for existing browsers: drop every secondary index from
 // all object stores while preserving the stores, their primary keys and rows.
 async ensurePrimaryKeyOnlySchemas(dbName) {
  try {
   const info = await this.getRawDbInfo(dbName);
   if (!info || !info.stores.length) return false;
   const hasSecondaryIndex = info.stores.some(s => (s.indexes || []).length > 0);
   if (!hasSecondaryIndex) return false;
   const schema = {};
   info.stores.forEach(s => { schema[s.name] = this.buildSchemaFromRawStore(s); });
   const cached = this.dbCache.get(dbName);
   if (cached && typeof cached.close === "function") {
    try { await cached.close(); } catch (e) { }
   }
   this.dbCache.delete(dbName);
   const storedVersion = this.getPersistedVersion(dbName);
   const currentVersion = Math.max(
    Math.floor((info.version || 0) / 10),
    storedVersion,
    this.versionCache.get(dbName) || 0,
    (cached && cached.verno) || 0
   );
   const newVersion = currentVersion + 1;
   const migratedDb = new Dexie(dbName);
   migratedDb.on('versionchange', function () {
    try { migratedDb.close(); } catch (e) { }
   });
   migratedDb.on('blocked', function () {
    console.warn("IndexedDB primary-key-only migration blocked for " + dbName + ". Close other tabs using this site.");
   });
   migratedDb.version(newVersion).stores(schema);
   await migratedDb.open();
   this.dbCache.set(dbName, migratedDb);
   this.versionCache.set(dbName, newVersion);
   this.setPersistedVersion(dbName, newVersion);
   const stored = this.readStoredSchemas();
   info.stores.forEach(s => {
    const ix = schema[s.name];
    const existing = stored.find(entry => entry.tb === s.name);
    if (existing) existing.ix = ix;
    else stored.push({ tb: s.name, ix: ix });
   });
   this.storageSet("my1_in_indexedDBs", JSON.stringify(stored));
   return true;
  } catch (error) {
   console.warn("IndexedDB primary-key-only schema sync skipped for " + dbName + ":", error);
   return false;
  }
 }
 // Compatibility alias for existing callers.
 async ensureNonUniqueIndexes(dbName) {
  return this.ensurePrimaryKeyOnlySchemas(dbName);
 }
 async updateDbSchema(dbName, schemaUpdates) {
  return this.queueOperation(dbName, async () => {
   for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
    try {
     let db = this.dbCache.get(dbName) || new Dexie(dbName);
     const storedVersion = this.getPersistedVersion(dbName);
     const currentVersion = Math.max(
      this.versionCache.get(dbName) || 0,
      storedVersion,
      db.verno || 0
     );
     let newVersion = currentVersion + 1;

     if (db.isOpen()) await db.close();

     // 1. Get all existing registered schemas, normalized to primary-key only.
     const allSchemas = this.readStoredSchemas();
     const mergedSchema = {};

     // 2. First, load ALL existing tables (to prevent deletion)
     for (const schema of allSchemas) {
      const tableName = schema.tb;
      const actualName = tableName.includes('~') ? tableName.replace('~', '') : tableName;
      mergedSchema[actualName] = this.normalizeSchemaIx(schema.ix);
     }

     // 2b. Keep any real stores missing from the registry, primary-key only.
     const rawInfo = await this.getRawDbInfo(dbName);
     if (rawInfo) {
      const rawVerno = Math.floor((rawInfo.version || 0) / 10);
      if (rawVerno >= newVersion) newVersion = rawVerno + 1;
      if (rawInfo.stores) {
       rawInfo.stores.forEach(storeInfo => {
        mergedSchema[storeInfo.name] = this.buildSchemaFromRawStore(storeInfo);
       });
      }
     }

     // 3. Apply updates (new or modified tables) without removing any
     for (const { tableName, schema } of schemaUpdates) {
      mergedSchema[tableName] = this.normalizeSchemaIx(schema);
     }

     // 4. Proceed with version update
     const tempDb = new Dexie(dbName);
     tempDb.on('versionchange', function () {
      try { tempDb.close(); } catch (e) { }
     });
     tempDb.version(newVersion).stores(mergedSchema);

     try {
      await tempDb.open();
      if (db && db.isOpen()) await db.close();
      this.dbCache.set(dbName, tempDb);
      this.versionCache.set(dbName, newVersion);
      this.setPersistedVersion(dbName, newVersion);
      const storedNow = this.readStoredSchemas();
      for (const { tableName, schema } of schemaUpdates) {
       const ix = this.normalizeSchemaIx(schema);
       const existing = storedNow.find(s => s.tb === tableName);
       if (existing) existing.ix = ix;
       else storedNow.push({ tb: tableName, ix });
      }
      this.storageSet("my1_in_indexedDBs", JSON.stringify(storedNow));
      return;
     } catch (openError) {
      await tempDb.close();
      throw openError;
     }
    } catch (error) {
     if (error.message.includes('locked') && attempt < this.maxRetries) {
      await new Promise(resolve =>
       setTimeout(resolve, this.retryDelay * attempt));
      continue;
     }
     console.error('Failed to update database schema:', error);
     throw error;
    }
   }
  });
 }
 async handleNwTables(loaderId, dbName, tableNames) {
  if (typeof document !== 'undefined') {
   const loader = document.getElementById(loaderId);
   if (loader) loader.style.display = 'block';
  }

  const names = Array.isArray(tableNames) ? tableNames : [];
  try {
   // Existing devices may still have indexed stores; drop all secondary indexes
   // once while keeping every store and row before accessing/creating tables.
   await this.ensurePrimaryKeyOnlySchemas(dbName);
   // Process all tables (try access first, create if needed)
   const { results, successCount, failureCount } = await this.processTables(dbName, names);
   // Always open/cache the DB, even when the required table list is empty.
   try {
    await this.ensureDbOpen(dbName);
   } catch (openError) {
    console.warn('Could not ensure database open for ' + dbName + ':', openError);
   }

   if (failureCount > 0) {
    console.error("Failed tables:", results.filter(r => r.status === 'failed'));
   }

   return { successCount, failureCount, results };
  } catch (error) {
   console.error('Global error in handleNwTables:', error);
   return {
    successCount: 0,
    failureCount: names.length,
    results: [{ status: 'failed', message: `Global error: ${error.message}` }],
    error: error.message
   };
  } finally {
   if (typeof document !== 'undefined') {
    const loader = document.getElementById(loaderId);
    if (loader) loader.style.display = 'none';
   }
  }
 }
 async processTables(dbName, tableNames) {
  const results = [];
  let successCount = 0;
  let failureCount = 0;
  const tablesToCreate = [];

  // First try to access each table
  for (const tableName of tableNames) {
   const actualTableName = this.getActualTableName(tableName);
   try {
    const exists = await this.checkTableExists(dbName, actualTableName);
    if (exists) {
     results.push({
      table: actualTableName,
      status: 'exists',
      message: 'Table already exists'
     });
     successCount++;
     continue;
    } else {
     tablesToCreate.push(tableName);
    }
   } catch (error) {
    console.error(`Error checking table ${actualTableName}:`, error);
    tablesToCreate.push(tableName);
   }
  }

  // Process tables that need creation
  if (tablesToCreate.length > 0) {
   const creationResults = await this.createTables(dbName, tablesToCreate);
   results.push(...creationResults.results);
   successCount += creationResults.successCount;
   failureCount += creationResults.failureCount;
  }

  return { results, successCount, failureCount };
 }
 async checkTableExists(dbName, tableName) {
  try {
   let db = this.dbCache.get(dbName);
   if (!db) {
    db = new Dexie(dbName);
    await db.open().catch(() => { });
    this.dbCache.set(dbName, db);
   }

   if (!db.isOpen()) {
    await db.open();
   }

   const exists = Array.isArray(db.tables) && db.tables.some(t => t && t.name === tableName) && db.table(tableName) !== undefined;
   return exists;
  } catch (error) {
   console.error(`Error checking if table ${tableName} exists:`, error);
   return false;
  }
 }
 async createTables(dbName, tableNames) {
  const localStorageKey = "my1_in_indexedDBs";
  const storedSchemas = this.readStoredSchemas();
  const results = [];
  let successCount = 0;
  let failureCount = 0;
  const schemaUpdates = [];

  for (const tableName of tableNames) {
   const [baseName, suffix] = tableName.includes('~') ? tableName.split('~') : [tableName, null];
   const actualTableName = suffix ? `${baseName}${suffix}` : tableName;

   try {
    // Creation uses primary-key-only defaults (no my1xi.da or index schema).
    const ix = this.getDefaultTableSchema(baseName);
    schemaUpdates.push({
     tableName: actualTableName,
     schema: ix
    });

    const existingIdx = storedSchemas.findIndex(s => s.tb === actualTableName);
    if (existingIdx >= 0) {
     storedSchemas[existingIdx] = { ...storedSchemas[existingIdx], ix: ix };
    } else {
     storedSchemas.push({ tb: actualTableName, ix: ix });
    }
    this.storageSet(localStorageKey, JSON.stringify(storedSchemas));
   } catch (error) {
    results.push({
     table: actualTableName,
     status: 'failed',
     message: error.message
    });
    failureCount++;
   }
  }

  if (schemaUpdates.length > 0) {
   try {
    await this.updateDbSchema(dbName, schemaUpdates);
    schemaUpdates.forEach(update => {
     results.push({
      table: update.tableName,
      status: 'created',
      message: 'Table created successfully'
     });
     successCount++;
    });
   } catch (error) {
    schemaUpdates.forEach(update => {
     results.push({
      table: update.tableName,
      status: 'failed',
      message: `Creation failed: ${error.message}`
     });
     failureCount++;
    });
   }
  }

  return { results, successCount, failureCount };
 }
 async getSchema(tableKey) {
  // Compatibility shim: every table schema is primary-key only.
  const ix = this.getDefaultTableSchema(tableKey);
  return { tb: tableKey, ix: ix };
 }
 getActualTableName(tableName) {
  return tableName.includes('~') ?
   tableName.replace('~', '') :
   tableName;
 }
 async processNotificationPayload(payload) {
  const result = {
   success: [],
   failed: [],
   message: 'Processing completed'
  };

  try {
   if (!payload?.data) {
    throw new Error('Invalid payload: missing data field');
   }

   const { data } = payload;

   let tablesData;
   try {
    tablesData = JSON.parse(data.tbs);
    if (!Array.isArray(tablesData)) {
     throw new Error('tbs data is not an array');
    }
   } catch (e) {
    throw new Error(`Failed to parse tbs data: ${e.message}`);
   }

   const dbName = `my1_in_${data.tn}_${data.tp}_${data.fi}_${data.fk}`;

   for (const tableData of tablesData) {
    const tableName = tableData.tb;
    const records = tableData.ros || [];
    const compoundIndexFields = tableData.i_x ? tableData.i_x.split(',') : null;

    if (!tableName) {
     result.failed.push({
      table: 'unknown',
      reason: 'Missing table name in payload',
      records: []
     });
     continue;
    }

    try {
     // Ensure table exists
     await this.handleNwTables(null, dbName, [tableName]);

     // Process as partial updates (fewColumns=true)
     const insertResult = await this.insertToDexie(
      dbName,
      tableName,
      records,
      true, // fewColumns
      compoundIndexFields // Pass the dynamic compound index fields
     );

     if (insertResult.success) {
      result.success.push({
       table: tableName,
       count: records.length,
       status: 'processed'
      });
     } else {
      throw new Error(insertResult.error);
     }
    } catch (error) {
     result.failed.push({
      table: tableName,
      reason: error.message,
      records: records
     });
    }
   }
  } catch (error) {
   console.error('Error in processNotificationPayload:', error);
   result.error = error.message;
   result.message = 'Processing failed';
  }

  return result;
 }
// Open (or create) a connection deriving the schema from the real object
// stores (primary-key only), fallback to the normalized registry for new DBs.
async openExisting(dbName) {
 const db = new Dexie(dbName);
 const storedVersion = this.getPersistedVersion(dbName);
 const rawInfo = await this.getRawDbInfo(dbName);
 const schema = {};
 let rawVerno = 0;
 if (rawInfo && rawInfo.stores && rawInfo.stores.length) {
  rawInfo.stores.forEach(storeInfo => {
   schema[storeInfo.name] = this.buildSchemaFromRawStore(storeInfo);
  });
  rawVerno = Math.floor((rawInfo.version || 0) / 10);
 } else {
  const allSchemas = this.readStoredSchemas();
  for (const s of allSchemas) {
   const actualName = s.tb.includes('~') ? s.tb.replace('~', '') : s.tb;
   schema[actualName] = this.normalizeSchemaIx(s.ix);
  }
 }
 const targetVersion = Math.max(rawVerno, storedVersion, 1);
 db.on('versionchange', function () {
  try { db.close(); } catch (e) { }
 });
 db.version(targetVersion).stores(schema);
 try {
  await db.open();
 } catch (e) {
  await db.close().catch(() => { });
 }
 return db;
}
async ensureDbOpen(dbName) {
 let db = this.dbCache.get(dbName);
 if (!db || (typeof db.isOpen === 'function' && !db.isOpen())) {
  await this.ensurePrimaryKeyOnlySchemas(dbName);
  db = this.dbCache.get(dbName);
  if (!db || (typeof db.isOpen === 'function' && !db.isOpen())) {
   db = await this.openExisting(dbName);
   this.dbCache.set(dbName, db);
   if (!db.isOpen()) {
    try { await db.open(); } catch (e) { }
   }
  }
 }
 return db;
 }
 async getMaxDateRecords(dbName, queries) {
  return this.queueOperation(dbName, async () => {
   const results = [];
   const db = await this.ensureDbOpen(dbName);

   for (const query of queries) {
    try {
     // Set default column values if not provided
     const column = query.col || query.column || 'b';
     const cl = query.cl || column; // Use the same value for both if cl not provided

     const cleanTableName = this.getActualTableName(query.tb);
     const table = db.table(cleanTableName);
     if (!table) {
        console.warn('Table ' + cleanTableName + ' not found');
      results.push({
       tb: cleanTableName,
       ...(cl !== 'b' && { cl: cl }),
       la: "1970-01-01 00:00"
      });
      continue;
     }

     // No secondary indexes exist; compute the max by scanning the table.
     let maxRecord;
     const allRecords = await table.toArray();
     if (allRecords.length > 0) {
      maxRecord = allRecords.reduce((max, record) =>
       record[column] > max[column] ? record : max
      );
     }

     if (maxRecord && maxRecord[column]) {
      results.push({
       tb: cleanTableName.split('_').pop(),
       ...(cl !== 'b' && { cl: cl }),
       la: maxRecord[column]
      });
     } else {
        console.warn('No records found or no date value');
      results.push({
       tb: cleanTableName.split('_').pop(),
       ...(cl !== 'b' && { cl: cl }),
       la: "1970-01-01 00:00"
      });
     }
    } catch (error) {
     const cleanTableName = this.getActualTableName(query.tb);
     const column = query.col || query.column || 'b';
     const cl = query.cl || column;
     console.warn('No records found or no date value: ' + error.message);
     results.push({
      tb: cleanTableName.split('_').pop(),
      ...(cl !== 'b' && { cl: cl }),
      la: "1970-01-01 00:00"
     });
    }
   }
   return results;
  });
 }
 async getAllRecords(dbName, tableName, limit) {
  return this.queueOperation(dbName, async () => {
   try {
    const db = await this.ensureDbOpen(dbName);
    if (!db) throw new Error("Database not initialized");

    const cleanTableName = this.getActualTableName(tableName);
    const table = db.table(cleanTableName);
    if (!table) throw new Error(`Table ${cleanTableName} not found`);

    // Get all records by default, apply limit if specified
    const collection = table.toCollection();
    return limit ? await collection.limit(limit).toArray()
     : await collection.toArray();
   } catch (error) {
    console.error(`Error getting records from ${tableName}:`, error);
    throw error;
   }
  });
 }
 // // 1. Delete ALL records in a table
 // await dbDexieManager.deleteRecords('myDB', 'users', null);
 // // 2. Delete SINGLE record by primary key (assuming 'a' is auto-increment key)
 // await dbDexieManager.deleteRecords('myDB', 'users', 123);
 // // 3. Delete MULTIPLE records by simple condition
 // await dbDexieManager.deleteRecords('myDB', 'users', { status: 'inactive' });
 // // 4. Delete using COMPOUND INDEX (array fields format)
 // await dbDexieManager.deleteRecords('myDB', 'users', { department: 'IT', role: 'contractor' }, ['department', 'role']);
 // // 5. Delete using COMPOUND INDEX (comma-separated string format)
 // await dbDexieManager.deleteRecords('myDB', 'users', { department: 'HR', role: 'intern' }, 'department,role');
 // // 6. Batch delete after QUERYING records first
 // (await dbDexieManager.getAllRecords('myDB', 'orders')).filter(o => o.status === 'cancelled').forEach(o => dbDexieManager.deleteRecords('myDB', 'orders', o.a));
 async deleteRecords(dbName, tableName, whereCondition = null, compoundIndexFields = null) {
  return this.queueOperation(dbName, async () => {
   try {
    const db = await this.ensureDbOpen(dbName);
    if (!db) throw new Error("Database not initialized");

    const cleanTableName = this.getActualTableName(tableName);
    const table = db.table(cleanTableName);
    if (!table) throw new Error(`Table ${cleanTableName} not found`);

    if (whereCondition === null) {
     // Delete all records in the table
     await table.clear();
     return { success: true, count: -1, message: "All records deleted" };
    }

    const primKeyName = this.getTablePrimaryKeyName(table);
    const findMatchingKeys = async (fields, condition) => {
     const records = await table.toArray();
     const matches = records.filter(row => this.matchesFields(row, condition, fields));
     return matches
      .map(row => row[primKeyName])
      .filter(key => key !== undefined && key !== null);
    };

    if (compoundIndexFields) {
     // Match the requested fields in memory (no secondary index required).
     const keyFields = this.normalizeMatchFields(compoundIndexFields);
     if (!whereCondition || typeof whereCondition !== 'object') {
      throw new Error("Object condition required with match fields");
     }
     const missingFields = keyFields.filter(f => !(f in whereCondition));
     if (missingFields.length > 0) {
      throw new Error(`Missing match fields: ${missingFields.join(', ')}`);
     }
     const keys = await findMatchingKeys(keyFields, whereCondition);
     if (keys.length > 0) await table.bulkDelete(keys);
     return { success: true, count: keys.length };
    }

    // Handle object conditions by scanning and deleting matching primary keys.
    if (typeof whereCondition === 'object') {
     const fields = Object.keys(whereCondition);
     if (fields.length === 0) return { success: true, count: 0 };
     const keys = await findMatchingKeys(fields, whereCondition);
     if (keys.length > 0) await table.bulkDelete(keys);
     return { success: true, count: keys.length };
    }

    // Handle primary key deletion
    await table.delete(whereCondition);
    return { success: true, count: 1 };

   } catch (error) {
    console.error(`Error deleting records from ${tableName}:`, error);
    return {
     success: false,
     error: error.message,
     details: {
      dbName,
      tableName,
      whereCondition,
      compoundIndexFields
     }
    };
   }
  });
 }
}
const dbDexieManager = new DexieDBManager();