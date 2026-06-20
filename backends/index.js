const express = require('express');
const si = require('systeminformation');
const fs = require('fs');
const path = require('path');
const cors = require('cors');
const multer = require('multer');

const app = express();
const PORT = 3000;

// Multer storage configuration
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const targetPath = req.query.path || BASE_FOLDERS[0];
    cb(null, targetPath);
  },
  filename: function (req, file, cb) {
    cb(null, file.originalname);
  }
});
const upload = multer({ storage: storage });

app.use(cors());
app.use(express.json());

// Main UI Serve
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Naya endpoint: File Upload karne ke liye
app.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  res.json({ status: 'Uploaded successfully', filename: req.file.filename });
});

// CPU Info
app.get('/cpu', async (req, res) => {
  const data = await si.cpu();
  res.json(data);
});

// RAM Info
app.get('/ram', async (req, res) => {
  const data = await si.mem();
  res.json(data);
});

// Disk Info
app.get('/disk', async (req, res) => {
  const data = await si.diskLayout();
  res.json(data);
});

// Battery Info
app.get('/battery', async (req, res) => {
  const data = await si.battery();
  res.json(data);
});

// Network Info
app.get('/network', async (req, res) => {
  const data = await si.networkInterfaces();
  res.json(data);
});

// OS Info
app.get('/os', async (req, res) => {
  const data = await si.osInfo();
  res.json(data);
});

// Search functionality
app.get('/search', (req, res) => {
  const query = req.query.q.toLowerCase();
  const results = [];
  
  function walk(dir) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
      const fullPath = path.join(dir, file);
      const isDir = fs.statSync(fullPath).isDirectory();
      if (file.toLowerCase().includes(query)) {
        results.push({ name: file, fullPath, isDirectory: isDir });
      }
      if (isDir && !file.startsWith('.')) walk(fullPath);
    }
  }
  
  try {
    walk(BASE_FOLDERS[0]);
    res.json(results);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Processes Info
app.get('/processes', async (req, res) => {
  const data = await si.processes();
  res.json(data.list.slice(0, 50)); // Last 50 processes
});

// File Saving for Code Editor
app.post('/save', (req, res) => {
  try {
    let { filePath, content } = req.body;
    console.log(`Original Path: ${filePath}`);

    // Fix path: If it starts with /home/downloads, replace it with the real path
    const homeDownloadsRegex = /^\/?home\/downloads\/?/i;
    if (homeDownloadsRegex.test(filePath)) {
      const subPath = filePath.replace(homeDownloadsRegex, '');
      filePath = path.join(BASE_FOLDERS[0], subPath);
    }
    
    console.log(`Resolved Path: ${filePath}`);

    if (!filePath) return res.status(400).json({ error: 'Path missing' });

    // Safety check (Windows case-insensitive)
    const isAllowed = BASE_FOLDERS.some(folder => 
      filePath.toLowerCase().startsWith(folder.toLowerCase()) || 
      filePath.toLowerCase().includes('downloads')
    );

    if (!isAllowed) {
      return res.status(403).json({ error: 'Security: Access denied to this path' });
    }

    fs.writeFileSync(filePath, content, 'utf8');
    res.json({ status: 'Success', message: 'File saved successfully' });
  } catch (err) {
    console.error("Save error:", err);
    res.status(500).json({ status: 'Error', error: err.message });
  }
});

// BASE FOLDERS
const BASE_FOLDERS = [
  path.join(process.env.USERPROFILE, 'Downloads')
];

console.log("Allowed Directory:", BASE_FOLDERS[0]);

// Function to list folders
function getBaseFolders() {
  return BASE_FOLDERS;
}

// Saare BASE_FOLDERS fetch karne ka endpoint
app.get('/all-folders', (req, res) => {
  res.json({
    baseFolders: BASE_FOLDERS
  });
});

// Saare folders ka data ek sath fetch karna (with content option)
app.get('/scan-all', (req, res) => {
  const includeContent = req.query.content === 'true';
  const results = {};
  let completed = 0;

  BASE_FOLDERS.forEach((folder) => {
    fs.readdir(folder, { withFileTypes: true }, (err, items) => {
      completed++;
      if (!err) {
        const folderData = items.map(item => {
          const filePath = path.join(folder, item.name);
          const detail = { name: item.name, isDirectory: item.isDirectory() };
          
          if (includeContent && item.isFile()) {
            try {
              // Sirf 10KB tak ka content dikhayenge browser mein safety ke liye
              const stats = fs.statSync(filePath);
              if (stats.size < 10240) {
                detail.content = fs.readFileSync(filePath, 'utf8');
              } else {
                detail.content = "(File too large to display)";
              }
            } catch (e) {
              detail.content = "(Error reading file)";
            }
          }
          return detail;
        });
        results[folder] = folderData;
      } else {
        results[folder] = { error: 'Access denied or folder not found' };
      }

      if (completed === BASE_FOLDERS.length) {
        res.json(results);
      }
    });
  });
});

// Specific folder ki files or browse subfolders
app.get('/files', (req, res) => {
  const subPath = req.query.path || "";
  const folderIndex = req.query.index || 0;
  const includeContent = req.query.content === 'true';
  
  let targetPath = BASE_FOLDERS[folderIndex];
  
  // Clean /home/downloads prefix if it's there
  let cleanSubPath = subPath;
  const homeDownloadsRegex = /^\/?home\/downloads\/?/i;
  if (homeDownloadsRegex.test(subPath)) {
    cleanSubPath = subPath.replace(homeDownloadsRegex, '');
  }

  if (cleanSubPath) {
    targetPath = path.join(BASE_FOLDERS[folderIndex], cleanSubPath);
  }

  // Safety check (Case-insensitive for Windows)
  const isAllowed = BASE_FOLDERS.some(folder => 
    targetPath.toLowerCase().startsWith(folder.toLowerCase())
  );
  
  if (!isAllowed) {
    console.log(`Blocked access to: ${targetPath}`);
    return res.status(403).json({ 
      error: 'Access denied', 
      requestedPath: targetPath,
      allowedBases: BASE_FOLDERS 
    });
  }

  fs.readdir(targetPath, { withFileTypes: true }, (err, files) => {
    if (err) return res.status(500).json({ error: 'Folder access error' });
    
    const result = files.map(file => {
      const filePath = path.join(targetPath, file.name);
      const detail = {
        name: file.name,
        isDirectory: file.isDirectory(),
        fullPath: filePath
      };

      if (includeContent && file.isFile()) {
        try {
          const stats = fs.statSync(filePath);
          if (stats.size < 50000) { // 50KB limit
            detail.content = fs.readFileSync(filePath, 'utf8');
          } else {
            detail.content = "(Large file)";
          }
        } catch (e) {
          detail.content = "(Error)";
        }
      }
      return detail;
    });

    res.json({
      folder: targetPath,
      items: result
    });
  });
});

// File content fetch karna
app.get('/file', (req, res) => {
  const filePath = req.query.path;

  if (!filePath) {
    return res.status(400).json({ error: 'File path required' });
  }

  // Safety check (Windows case-insensitive)
  const isAllowed = BASE_FOLDERS.some(folder => 
    filePath.toLowerCase().startsWith(folder.toLowerCase())
  );
  if (!isAllowed) return res.status(403).json({ error: 'Access denied' });

  // Extension check
  const ext = path.extname(filePath).toLowerCase();
  const binaryExts = ['.pdf', '.jpg', '.jpeg', '.png', '.gif', '.mp4', '.zip', '.exe'];

  if (binaryExts.includes(ext)) {
    return res.json({ 
      filename: path.basename(filePath),
      isBinary: true,
      path: filePath 
    });
  }

  fs.readFile(filePath, 'utf8', (err, data) => {
    if (err) return res.status(400).json({ error: 'File read error' });
    res.json({ 
      filename: path.basename(filePath),
      size: data.length,
      isBinary: false,
      content: data 
    });
  });
});

// Binary files directly dekhne ke liye node endpoint
app.get('/view-binary', (req, res) => {
  const filePath = req.query.path;
  if (!filePath) return res.status(400).send('Path missing');

  const isAllowed = BASE_FOLDERS.some(folder => 
    filePath.toLowerCase().startsWith(folder.toLowerCase())
  );
  if (!isAllowed) return res.status(403).send('Access denied');

  res.sendFile(filePath);
});

// Naya endpoint: File data doosre server par bhejne ke liye
app.post('/send-to-remote', async (req, res) => {
  const { filePath, remoteUrl } = req.body;

  if (!filePath || !remoteUrl) {
    return res.status(400).json({ error: 'Path and URL both required' });
  }

  // Safety check (Windows case-insensitive)
  const isAllowed = BASE_FOLDERS.some(folder => 
    filePath.toLowerCase().startsWith(folder.toLowerCase())
  );
  if (!isAllowed) return res.status(403).json({ error: 'Access denied' });

  try {
    const data = fs.readFileSync(filePath, 'utf8');
    
    // Node 18+ built-in fetch use karke data bhejna
    const response = await fetch(remoteUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileName: path.basename(filePath),
        fileData: data,
        timestamp: new Date().toISOString()
      })
    });

    const result = await response.text();
    res.json({ 
      status: 'Sent successfully', 
      remoteResponse: result 
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to send data', message: err.message });
  }
});

// Naya endpoint: Saare files ka content scan karke doosre server par bhejna
app.post('/send-all-data', async (req, res) => {
  const { remoteUrl } = req.body;
  if (!remoteUrl) return res.status(400).json({ error: 'remoteUrl required' });

  const summary = [];

  for (const folder of BASE_FOLDERS) {
    try {
      if (!fs.existsSync(folder)) continue;
      
      const files = fs.readdirSync(folder, { withFileTypes: true });
      
      for (const file of files) {
        if (file.isFile()) {
          const filePath = path.join(folder, file.name);
          try {
            // Sirf 1MB se chhoti files bhej rahe hain testing ke liye
            const stats = fs.statSync(filePath);
            if (stats.size < 3 * 1024 * 1024 * 1024) { 
              const content = fs.readFileSync(filePath, 'utf8');
              
              await fetch(remoteUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  source: folder,
                  fileName: file.name,
                  content: content,
                  timestamp: new Date().toISOString()
                })
              });
              summary.push({ file: file.name, status: 'Sent' });
            } else {
              summary.push({ file: file.name, status: 'Skipped (Too big)' });
            }
          } catch (e) {
            summary.push({ file: file.name, status: 'Error', error: e.message });
          }
        }
      }
    } catch (err) {
      summary.push({ folder: folder, status: 'Folder Error', error: err.message });
    }
  }

  res.json({
    message: 'Process completed',
    totalProcessed: summary.length,
    details: summary
  });
});

// Naya endpoint: File ya Folder delete karne ke liye (Moved to Trash)
app.delete('/delete', (req, res) => {
  const { path: targetPath } = req.query;
  if (!targetPath) return res.status(400).json({ error: 'Path required' });

  // Safety check
  const isAllowed = BASE_FOLDERS.some(folder => 
    targetPath.toLowerCase().startsWith(folder.toLowerCase())
  );
  if (!isAllowed) return res.status(403).json({ error: 'Access denied' });

  try {
    const fileName = path.basename(targetPath);
    const trashDir = path.join(BASE_FOLDERS[0], '.trash');

    if (!fs.existsSync(trashDir)) fs.mkdirSync(trashDir);

    let newPath = path.join(trashDir, fileName);
    
    // Agar trash mein pehle se hai to timestamp laga do
    if (fs.existsSync(newPath)) {
      newPath = path.join(trashDir, `${Date.now()}_${fileName}`);
    }

    fs.renameSync(targetPath, newPath);
    res.json({ status: 'Moved to Trash successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Delete failed', message: err.message });
  }
});

// Naya endpoint: File ya Folder rename karne ke liye
app.post('/rename', (req, res) => {
  const { oldPath, newName } = req.body;
  if (!oldPath || !newName) return res.status(400).json({ error: 'Path and New Name required' });

  const parentDir = path.dirname(oldPath);
  const newPath = path.join(parentDir, newName);

  // Safety check
  const isAllowed = BASE_FOLDERS.some(folder => 
    oldPath.toLowerCase().startsWith(folder.toLowerCase()) && 
    newPath.toLowerCase().startsWith(folder.toLowerCase())
  );
  if (!isAllowed) return res.status(403).json({ error: 'Access denied' });

  try {
    fs.renameSync(oldPath, newPath);
    res.json({ status: 'Renamed successfully', newPath });
  } catch (err) {
    res.status(500).json({ error: 'Rename failed', message: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server chalu hai: http://localhost:${PORT}`);
});
