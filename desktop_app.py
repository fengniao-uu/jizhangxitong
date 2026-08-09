# -*- coding: utf-8 -*-
import sys
import os
import webbrowser
import threading
import time
import socket
import tkinter as tk
from tkinter import ttk, messagebox
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BASE_DIR / "backend"))
os.chdir(BASE_DIR)

server_thread = None
server_running = False
lan_enabled = False

def get_local_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except:
        return "127.0.0.1"

def get_all_ips():
    ips = []
    try:
        hostname = socket.gethostname()
        ips.append(("Local", socket.gethostbyname(hostname)))
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        try:
            s.connect(("8.8.8.8", 80))
            local_ip = s.getsockname()[0]
            ips.append(("LAN", local_ip))
        finally:
            s.close()
    except:
        pass
    return ips

def start_flask_server(host="0.0.0.0", port=5000):
    global server_running
    try:
        from app import app
        app.run(host=host, port=port, debug=False, threaded=True, use_reloader=False)
    except Exception as e:
        print(f"Server error: {e}")
        server_running = False

def start_server():
    global server_thread, server_running, lan_enabled
    if server_running:
        return
    host = "0.0.0.0" if lan_enabled else "127.0.0.1"
    server_thread = threading.Thread(target=start_flask_server, args=(host, 5000), daemon=True)
    server_thread.start()
    server_running = True
    time.sleep(1)

def stop_server():
    global server_running
    server_running = False

class DesktopApp:
    def __init__(self, root):
        self.root = root
        self.root.title("Smart Accounting System v1.0")
        self.root.geometry("520x380")
        self.root.resizable(False, False)
        self._build_ui()
        self._update_status()
    
    def _build_ui(self):
        main_frame = ttk.Frame(self.root, padding="20")
        main_frame.pack(fill=tk.BOTH, expand=True)
        
        title_label = ttk.Label(main_frame, text="Smart Accounting System", font=("Microsoft YaHei", 18, "bold"))
        title_label.pack(pady=(0, 10))
        
        status_frame = ttk.LabelFrame(main_frame, text="Service Status", padding="15")
        status_frame.pack(fill=tk.X, pady=(0, 15))
        
        self.status_var = tk.StringVar(value="Service Not Started")
        self.status_label = ttk.Label(status_frame, textvariable=self.status_var, font=("Microsoft YaHei", 12))
        self.status_label.pack()
        
        net_frame = ttk.LabelFrame(main_frame, text="Network Info", padding="15")
        net_frame.pack(fill=tk.X, pady=(0, 15))
        
        self.ip_text = tk.Text(net_frame, height=4, width=50, font=("Consolas", 10))
        self.ip_text.pack()
        self.ip_text.insert("1.0", "Click LAN button to view IP addresses\n")
        self.ip_text.config(state=tk.DISABLED)
        
        url_frame = ttk.LabelFrame(main_frame, text="Access URL", padding="15")
        url_frame.pack(fill=tk.X, pady=(0, 15))
        
        self.url_var = tk.StringVar(value="http://127.0.0.1:5000")
        self.url_label = ttk.Label(url_frame, textvariable=self.url_var, font=("Consolas", 11), foreground="blue")
        self.url_label.pack()
        
        btn_frame = ttk.Frame(main_frame)
        btn_frame.pack(fill=tk.X, pady=(0, 10))
        
        self.lan_btn = ttk.Button(btn_frame, text="Enable LAN", command=self.toggle_lan, width=15)
        self.lan_btn.pack(side=tk.LEFT, padx=(0, 10))
        
        ttk.Button(btn_frame, text="Open Browser", command=self.open_browser, width=12).pack(side=tk.LEFT, padx=(0, 10))
        ttk.Button(btn_frame, text="Copy URL", command=self.copy_url, width=12).pack(side=tk.LEFT)
        
        info_label = ttk.Label(main_frame, text="When LAN is enabled, devices on same WiFi can access via IP", font=("Microsoft YaHei", 9), foreground="gray")
        info_label.pack()
    
    def toggle_lan(self):
        global lan_enabled
        if not lan_enabled:
            lan_enabled = True
            self.lan_btn.config(text="Disable LAN")
            self._update_status()
            self._update_ip_info()
            if not server_running:
                start_server()
                self.root.after(1500, self._update_status)
        else:
            lan_enabled = False
            self.lan_btn.config(text="Enable LAN")
            self._update_status()
            self._update_ip_info()
            if server_running:
                stop_server()
                time.sleep(0.5)
                start_server()
    
    def _update_status(self):
        global server_running, lan_enabled
        if server_running:
            if lan_enabled:
                self.status_var.set("Running (LAN Mode)")
                self.status_label.config(foreground="green")
            else:
                self.status_var.set("Running (Local Mode)")
                self.status_label.config(foreground="green")
        else:
            self.status_var.set("Not Started")
            self.status_label.config(foreground="gray")
    
    def _update_ip_info(self):
        ips = get_all_ips()
        self.ip_text.config(state=tk.NORMAL)
        self.ip_text.delete("1.0", tk.END)
        for name, ip in ips:
            self.ip_text.insert(tk.END, f"{name}: {ip}\n")
        if lan_enabled and server_running and ips:
            self.url_var.set(f"http://{ips[0][1]}:5000")
        else:
            self.url_var.set("http://127.0.0.1:5000")
        self.ip_text.config(state=tk.DISABLED)
    
    def open_browser(self):
        webbrowser.open(self.url_var.get())
    
    def copy_url(self):
        self.root.clipboard_clear()
        self.root.clipboard_append(self.url_var.get())
        self.root.update()
        messagebox.showinfo("Info", "URL copied to clipboard!")

def main():
    start_server()
    root = tk.Tk()
    app = DesktopApp(root)
    
    def update_loop():
        app._update_ip_info()
        root.after(5000, update_loop)
    
    root.after(2000, update_loop)
    
    def on_close():
        stop_server()
        root.quit()
    
    root.protocol("WM_DELETE_WINDOW", on_close)
    root.mainloop()

if __name__ == "__main__":
    main()