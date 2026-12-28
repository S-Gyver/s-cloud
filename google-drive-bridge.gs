/**
 * Sahai Cloud <-> Google Drive Bridge (Google Apps Script)
 * วิธีติดตั้ง (ใช้เวลาไม่ถึง 1 นาที):
 * 1. เข้า https://script.new แล้วลบโค้ดเดิมทิ้ง วางโค้ดนี้ทั้งหมดลงไป
 * 2. กด Deploy (ทำให้ใช้งานได้) -> New deployment (การทำให้ใช้งานได้รายการใหม่)
 * 3. เลือกประเภท: Web app (เว็บแอป)
 *    - Execute as: Me (ฉัน)
 *    - Who has access: Anyone (ทุกคน)
 * 4. กด Deploy -> อนุญาตสิทธิ์ Google Drive -> คัดลอก Web app URL ไปวางในหน้า sahai_cloud!
 */

const ROOT_FOLDER_NAME = 'sahai_cloud';
// ถ้าอยากชี้ไปโฟลเดอร์ที่มีอยู่แล้ว ใส่ Folder ID ตรงนี้ได้ (เว้นว่างไว้จะสร้างโฟลเดอร์ sahai_cloud ให้อัตโนมัติ)
const CUSTOM_ROOT_FOLDER_ID = '';

function getRootFolder_() {
  if (CUSTOM_ROOT_FOLDER_ID) {
    return DriveApp.getFolderById(CUSTOM_ROOT_FOLDER_ID);
  }
  const it = DriveApp.getFoldersByName(ROOT_FOLDER_NAME);
  if (it.hasNext()) return it.next();
  return DriveApp.createFolder(ROOT_FOLDER_NAME);
}

function getOrCreatePath_(root, relPath) {
  const clean = String(relPath || '').replace(/^\/+|\/+$/g, '');
  if (!clean) return root;
  const parts = clean.split('/').filter(Boolean);
  let cur = root;
  for (let i = 0; i < parts.length; i++) {
    const name = parts[i];
    const it = cur.getFoldersByName(name);
    cur = it.hasNext() ? it.next() : cur.createFolder(name);
  }
  return cur;
}

function collectTree_(folder, prefix, outFolders, outFiles, depth) {
  if (depth > 8) return;
  const folderIt = folder.getFolders();
  while (folderIt.hasNext()) {
    const sub = folderIt.next();
    if (sub.isTrashed()) continue;
    const subPath = prefix ? prefix + '/' + sub.getName() : sub.getName();
    outFolders.push({
      id: sub.getId(),
      name: sub.getName(),
      fullPath: subPath,
      updatedAt: sub.getLastUpdated().toISOString(),
    });
    collectTree_(sub, subPath, outFolders, outFiles, depth + 1);
  }

  const fileIt = folder.getFiles();
  while (fileIt.hasNext()) {
    const f = fileIt.next();
    if (f.isTrashed()) continue;
    const id = f.getId();
    const mime = f.getMimeType() || 'application/octet-stream';
    const isTxt = mime === 'text/plain' || f.getName().toLowerCase().endsWith('.txt');
    outFiles.push({
      id: id,
      publicId: 'gdrive:' + id,
      name: f.getName(),
      size: f.getSize(),
      mimeType: mime,
      folderPath: prefix,
      createdAt: f.getLastUpdated().toISOString(),
      downloadUrl: 'https://drive.google.com/uc?export=download&id=' + id,
      viewUrl: 'https://drive.google.com/file/d/' + id + '/preview',
      isGDrive: true,
      isTxt: isTxt,
    });
  }
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    const action = params.action || 'list';
    const root = getRootFolder_();

    if (action === 'ping') {
      return jsonOut_({ ok: true, rootId: root.getId(), rootName: root.getName() });
    }

    if (action === 'readText' && params.id) {
      const f = DriveApp.getFileById(params.id);
      const text = f.getBlob().getDataAsString('UTF-8');
      return jsonOut_({ ok: true, id: params.id, content: text });
    }

    if (action === 'list') {
      const folders = [];
      const files = [];
      collectTree_(root, '', folders, files, 0);
      return jsonOut_({
        ok: true,
        rootId: root.getId(),
        rootName: root.getName(),
        folders: folders,
        files: files,
      });
    }

    return jsonOut_({ ok: false, error: 'Unknown action: ' + action });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const body = JSON.parse(raw);
    const action = body.action || '';
    const root = getRootFolder_();

    if (action === 'createFolder') {
      const parent = getOrCreatePath_(root, body.parentPath || '');
      const name = String(body.name || 'โฟลเดอร์ใหม่').trim();
      const created = parent.createFolder(name);
      return jsonOut_({ ok: true, id: created.getId(), name: created.getName() });
    }

    if (action === 'upload') {
      const targetFolder = getOrCreatePath_(root, body.folderPath || '');
      const name = String(body.name || 'untitled').trim();
      const mimeType = body.mimeType || 'application/octet-stream';
      let blob;
      if (typeof body.textContent === 'string') {
        blob = Utilities.newBlob(body.textContent, 'text/plain; charset=utf-8', name);
      } else {
        const bytes = Utilities.base64Decode(body.base64 || '');
        blob = Utilities.newBlob(bytes, mimeType, name);
      }
      const created = targetFolder.createFile(blob);
      try {
        created.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      } catch (shareErr) {}
      return jsonOut_({
        ok: true,
        id: created.getId(),
        name: created.getName(),
        size: created.getSize(),
        downloadUrl: 'https://drive.google.com/uc?export=download&id=' + created.getId(),
      });
    }

    if (action === 'updateText' && body.id) {
      const f = DriveApp.getFileById(body.id);
      if (body.name && body.name !== f.getName()) {
        f.setName(String(body.name).trim());
      }
      f.setContent(String(body.content || ''));
      return jsonOut_({ ok: true, id: f.getId(), name: f.getName(), size: f.getSize() });
    }

    if (action === 'rename' && body.id) {
      const newName = String(body.newName || '').trim();
      if (!newName) return jsonOut_({ ok: false, error: 'Missing newName' });
      if (body.isFolder) {
        DriveApp.getFolderById(body.id).setName(newName);
      } else {
        DriveApp.getFileById(body.id).setName(newName);
      }
      return jsonOut_({ ok: true });
    }

    if (action === 'move') {
      const destFolder = getOrCreatePath_(root, body.destPath || '');
      const fileIds = Array.isArray(body.fileIds) ? body.fileIds : [];
      const folderIds = Array.isArray(body.folderIds) ? body.folderIds : [];
      let moved = 0;
      fileIds.forEach(function (id) {
        if (!id) return;
        DriveApp.getFileById(id).moveTo(destFolder);
        moved++;
      });
      folderIds.forEach(function (id) {
        if (!id || id === destFolder.getId()) return;
        DriveApp.getFolderById(id).moveTo(destFolder);
        moved++;
      });
      return jsonOut_({ ok: true, moved: moved });
    }

    if (action === 'delete') {
      const fileIds = Array.isArray(body.fileIds) ? body.fileIds : [];
      const folderIds = Array.isArray(body.folderIds) ? body.folderIds : [];
      fileIds.forEach(function (id) {
        if (id) DriveApp.getFileById(id).setTrashed(true);
      });
      folderIds.forEach(function (id) {
        if (id) DriveApp.getFolderById(id).setTrashed(true);
      });
      return jsonOut_({ ok: true });
    }

    return jsonOut_({ ok: false, error: 'Unknown POST action: ' + action });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}
