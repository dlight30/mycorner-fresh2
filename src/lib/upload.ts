export function sendFile(url: string, file: File, fields: Record<string, string>, onP: (n: number) => void): Promise<Record<string, any>> {
  return new Promise((res, rej) => {
    const x = new XMLHttpRequest(); x.open("POST", url);
    x.upload.onprogress = (e) => e.lengthComputable && onP(Math.round((e.loaded / e.total) * 100));
    x.onload = () => { let j: Record<string, any> = {}; try { j = JSON.parse(x.responseText); } catch {} x.status < 300 ? res(j) : rej(new Error(j.error || "Upload failed.")); };
    x.onerror = () => rej(new Error("Network error. Try again."));
    const fd = new FormData(); fd.append("file", file); Object.entries(fields).forEach(([k, v]) => fd.append(k, v)); x.send(fd);
  });
}
