// Isi portofolio. Tambah proyek = salin satu blok { ... } di bawah, taruh gambarnya di folder img/.
// images: satu atau dua gambar. alt = keterangan gambar.
const PROJECTS = [
  {
    title: "MACS, a conveyor that sorts by material and colour",
    meta: "2026, team of six. Gold medal, IIIEX 2026",
    text: "A suitcase-sized industrial trainer. An Arduino Uno reads the inductive, capacitive and colour sensors and drives the servos, while an ESP32 handles weight, belt speed and communication. Operators watch and control it from a Haiwell touchscreen or the cloud.",
    tech: ["Arduino Uno", "ESP32", "Modbus RS485", "Haiwell HMI", "Cloud SCADA", "TCS3200", "HX711"],
    images: [
      { src: "img/macs.webp", alt: "The MACS conveyor wired to its open trainer case" },
      { src: "img/macs-hmi.webp", alt: "MACS touchscreen showing a blue object detected at 14 RPM" }
    ]
  },
  {
    title: "PRIME, a smart glove for stroke rehabilitation",
    meta: "2025, team of six. Silver medal, IIIEX 2025",
    text: "A pneumatic glove that opens and closes the hand of someone recovering from a stroke. It reads muscle activity, heart rate and blood oxygen, and a companion website lets a therapist schedule and monitor sessions remotely.",
    tech: ["ESP32", "MyoWare 2.0 EMG", "MAX30102", "Pneumatics", "Web dashboard"],
    images: [
      { src: "img/prime-open.webp", alt: "The PRIME glove with fingers open" },
      { src: "img/prime-closed.webp", alt: "The PRIME glove with fingers closed" }
    ]
  },
  {
    title: "IoT pedometer",
    meta: "2025, Politeknik Negeri Semarang",
    text: "A low-cost activity tracker that counts steps with an accelerometer, estimates distance and calories, and syncs to a live dashboard.",
    tech: ["ESP32", "ADXL345", "Firebase Firestore"],
    images: [{ src: "img/pedometer.webp", alt: "Pedometer dashboard with profile form and calorie count" }]
  },
  {
    title: "Cattle feed from coconut dregs",
    meta: "2023, high school research. Gold medal, AISEEF 2023",
    text: "High-nutrient biscuits for ruminants, made from coconut dregs with papaya and lamtoro leaves.",
    tech: ["Applied research"],
    images: [{ src: "img/biscuits.webp", alt: "Two pressed feed biscuits" }]
  },
  {
    title: "UPAFOAM roof tiles",
    meta: "2022, high school research. Silver medal, I2ASPO 2022",
    text: "Lightweight concrete roof tiles that put waste palm fibre and styrofoam to use.",
    tech: ["Applied research"],
    images: [{ src: "img/rooftile.webp", alt: "A finished concrete roof tile" }]
  }
];
