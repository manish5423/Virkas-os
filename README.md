# VIRKAS OS 🚀
### A Sophisticated Web-Based File Manager & System Monitor for Windows

VIRKAS OS is a professional, glassmorphism-inspired web interface that bridges your browser with your PC's local file system. Built with Node.js and Express, it provides deep management capabilities, system health tracking, and integrated developer tools—all accessible through a sleek, unified dashboard.

---

## ✨ Key Features

### 📁 Advanced File Management
- **Local Integration**: Direct access to your `Downloads` folder (and other configurable paths).
- **Interactive UI**: Perform File Rename, Delete (Move to Trash), and Upload operations with a single click.
- **Binary Support**: Native support for viewing PDFs, Images, and other media directly in the dashboard.

### 📊 System Health & Monitoring
- **Real-Time Dashboard**: Monitor CPU model/speed, RAM utilization (with visual progress bars), and OS architecture.
- **Process Manager**: View the top 50 active system processes, including their PID, CPU%, and Memory usage.
- **Network & Battery**: Under-the-hood support for tracking network interfaces and laptop battery status.

### 📜 Integrated Developer Tools
- **Live Code Editor**: Edit JavaScript, Python, Java, or Text files directly in the browser with a high-contrast dark theme.
- **Search Engine**: Instantly find files using the global search bar.
- **New File Creator**: Scaffold new scripts or documents without leaving the interface.

### 🛡️ Safety & Security
- **Path Locking**: Restricted access to specific base folders to prevent accidental system modifications.
- **Trash System**: Deleting a file moves it to a `.trash` folder for easy recovery.

---

## 🛠️ Technology Stack
- **Backend**: Node.js, Express.js
- **System API**: `systeminformation`
- **File Handling**: `fs` (Node Native), `multer` (Uploads)
- **Frontend**: HTML5, CSS3 (Glassmorphism), Vanilla JavaScript

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) installed on your machine.
- Windows OS (Optimized for Windows pathing).

### Installation
1. **Clone the repository**:
   ```bash
   git clone https://github.com/yourusername/virkas-os.git
   cd virkas-os
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the server**:
   ```bash
   node backends/index.js
   ```

4. **Open in browser**:
   Navigate to `http://localhost:3000`

---

## 📂 Project Structure
```text
Virkas/
├── backends/
│   ├── index.js      # Express Server & API Logic
│   └── index.html    # Glassmorphism Frontend UI
├── node_modules/     # Dependencies
├── package.json      # Project Configuration
└── README.md         # Documentation
```

---

## 🤝 Contributing
Feel free to fork this project, open issues, or submit PRs for new features like:
- Remote command execution
- User authentication
- Multi-folder configuration support

## 📄 License
MIT License. Created by Manish Saini.
