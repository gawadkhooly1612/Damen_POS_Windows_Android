/* Damen POS Manager 2.6.9 — local-only legacy data exporter
 * Run this script in the DevTools Console while the ORIGINAL 2.6.9 HTML app is open.
 * It reads IndexedDB "luxor" and all Local Storage keys for the current origin.
 * It does not modify, delete, upload, or transmit any source data.
 */
(async () => {
  "use strict";
  const DB_NAME = "luxor";
  const STORE_NAME = "kv";
  const startedAt = new Date().toISOString();

  const openExistingDatabase = () => new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME);
    request.onupgradeneeded = () => {
      // Never create an empty replacement database if the source database is missing.
      request.transaction.abort();
      reject(new Error('قاعدة البيانات الأصلية luxor غير موجودة؛ أوقف التصدير دون إنشاء قاعدة جديدة.'));
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("تعذر فتح قاعدة البيانات."));
    request.onblocked = () => reject(new Error("فتح قاعدة البيانات محجوب بواسطة تبويب آخر."));
  });

  const readStore = (db, storeName) => new Promise((resolve, reject) => {
    if (!db.objectStoreNames.contains(storeName)) {
      resolve({ name: storeName, records: [] });
      return;
    }
    const tx = db.transaction(storeName, "readonly");
    const store = tx.objectStore(storeName);
    const keysRequest = store.getAllKeys();
    const valuesRequest = store.getAll();
    let keys, values;
    keysRequest.onsuccess = () => { keys = keysRequest.result; };
    valuesRequest.onsuccess = () => { values = valuesRequest.result; };
    tx.oncomplete = () => {
      resolve({
        name: storeName,
        records: (keys || []).map((key, index) => ({ key, value: (values || [])[index] }))
      });
    };
    tx.onerror = tx.onabort = () => reject(tx.error || new Error("تعذرت قراءة مخزن " + storeName));
  });

  const toJsonSafe = (value) => {
    const seen = new WeakSet();
    return JSON.stringify(value, (_key, item) => {
      if (typeof item === "bigint") return { __damen_type: "BigInt", value: item.toString() };
      if (item instanceof Date) return { __damen_type: "Date", value: item.toISOString() };
      if (item instanceof ArrayBuffer) {
        return { __damen_type: "ArrayBuffer", value: Array.from(new Uint8Array(item)) };
      }
      if (ArrayBuffer.isView(item)) {
        return {
          __damen_type: item.constructor.name,
          value: Array.from(new Uint8Array(item.buffer, item.byteOffset, item.byteLength))
        };
      }
      if (typeof Blob !== "undefined" && item instanceof Blob) {
        return { __damen_type: "Blob", mime: item.type, size: item.size, note: "Blob bytes are not embedded by this exporter." };
      }
      if (item && typeof item === "object") {
        if (seen.has(item)) return { __damen_type: "CircularReference" };
        seen.add(item);
      }
      return item;
    }, 2);
  };

  let db;
  try {
    db = await openExistingDatabase();
    const stores = Array.from(db.objectStoreNames);
    if (!stores.includes(STORE_NAME)) {
      throw new Error('لم يتم العثور على مخزن البيانات المتوقع "kv". لم يتم تعديل أي بيانات.');
    }

    const indexedDbStores = [];
    for (const storeName of stores) indexedDbStores.push(await readStore(db, storeName));

    const localStorageData = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key !== null) localStorageData[key] = localStorage.getItem(key);
    }

    const payload = {
      format: "damen-pos-legacy-export",
      format_version: 1,
      exported_at: startedAt,
      source: {
        app_version: "2.6.9",
        page_url: location.href,
        origin: location.origin,
        database_name: DB_NAME,
        database_version: db.version,
        object_store_names: stores
      },
      indexeddb: indexedDbStores,
      local_storage: localStorageData
    };

    const canonical = toJsonSafe(payload);
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonical));
    const sha256 = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
    const output = JSON.stringify({ ...payload, integrity: { algorithm: "SHA-256", payload_sha256: sha256 } }, null, 2);
    const blob = new Blob([output], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const stamp = startedAt.replace(/[:.]/g, "-");
    link.href = url;
    link.download = "Damen_POS_2.6.9_legacy_backup_" + stamp + ".json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);

    const dbRecordCount = indexedDbStores.reduce((sum, store) => sum + store.records.length, 0);
    console.info("Damen POS export completed", {
      database: DB_NAME,
      stores: stores.length,
      indexeddb_records: dbRecordCount,
      local_storage_keys: Object.keys(localStorageData).length,
      sha256,
      file: link.download
    });
    alert(
      "اكتمل تصدير نسخة البيانات محليًا.\n" +
      "سجلات IndexedDB: " + dbRecordCount + "\n" +
      "مفاتيح LocalStorage: " + Object.keys(localStorageData).length + "\n\n" +
      "احتفظ بالملف في مكان آمن. لم يتم رفع أي بيانات إلى الإنترنت."
    );
  } catch (error) {
    console.error("Damen POS export failed:", error);
    alert("تعذر إكمال التصدير:\n" + (error && error.message ? error.message : String(error)));
  } finally {
    if (db) db.close();
  }
})();