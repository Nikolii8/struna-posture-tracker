<p align="center">
  <img src="docs/images/logo.png" alt="STRUNA logo" width="160">
</p>

<h1 align="center">STRUNA</h1>
<p align="center"><b>A wearable device for monitoring correct body posture</b><br>
TUES diploma project</p>

---

## About the project

Good posture means keeping the natural curves of the spine, with the shoulders relaxed and slightly drawn back. It looks effortless, but it is a habit that takes years to build and is easily lost.

Modern life involves long hours of sitting at a computer, using a phone and studying at a desk. In these positions the body slowly slumps: the back bends forward and the shoulders move in front of the body. Because the change is gradual, people rarely notice it in time. Holding such a posture for hours every day can lead to muscle imbalance, back and neck pain and, in the long run, lasting changes in posture. Children and teenagers are especially affected, as habits formed while they are growing often stay for life.

**STRUNA** is a small, autonomous wearable that watches posture so the user does not have to. Instead of relying on their own attention, the user is notified the moment their posture becomes incorrect.

## How it works

- The device is worn on the back and tracks, in real time, both the **curvature of the spine** and the **position of the shoulders**.
- It tells apart the different types of poor posture: **slouched back**, **rounded (forward) shoulders**, or **both at once**. Ordinary bending and short movements are not counted as errors.
- When an incorrect posture is held for a set amount of time, the device alerts the user with a **gentle vibration**.
- It recognises whether the user is **resting, walking or doing another activity**, and only reacts when an alert makes sense.
- The device works on its own. A companion **mobile app** allows:
  - calibration to the user's individual posture;
  - real-time monitoring;
  - progress tracking through statistics;
  - a **sport mode** for analysing posture during training.

## Hardware overview

| Block | Implementation |
|---|---|
| Sensors | Two 6-axis IMUs (LSM6DSV16X): one on the upper back and one on the sacrum (satellite board), plus a capacitive stretch sensor for the shoulders (FDC2214) |
| Control | nRF52840 Bluetooth Low Energy microcontroller |
| Communication | Bluetooth Low Energy link to the mobile app |
| Memory | Non-volatile flash for settings, calibration data and recorded measurements |
| Signalling | LRA vibration motor driven by a DRV2605L haptic driver |
| Power | Rechargeable Li-Po battery with USB-C charging, designed for at least 24 hours of autonomous use |

## Who it is for

The main target group is **children and teenagers**, but the device is also suitable for people who spend long hours at a computer and for athletes.

> STRUNA is **not a medical device**. It is a tool for building the habit of correct posture.

## Repository structure

```
struna-posture-tracker/
├── hardware/
│   ├── main-board/        KiCad project of the main board (worn between the shoulder blades)
│   ├── satellite-board/   KiCad project of the satellite IMU board (worn on the sacrum)
│   ├── libraries/         Custom symbols, footprints and 3D models
│   └── fabrication/       Gerber, BOM and pick-and-place files for manufacturing
├── firmware/              Firmware for the nRF52840 microcontroller
├── mobile-app/            Companion mobile application
├── web-app/               Web application / dashboard
├── mechanical/            3D models of the enclosure (STEP, STL)
└── docs/
    ├── images/            Logo, photos, renders and diagrams
    └── thesis/            Diploma thesis
```

## Author

**Nikol Ivanova**, 12th grade, Technological School "Electronic Systems" (TUES) at the Technical University of Sofia

Supervisor: **Eng. Simeon Ivanov**

---

© 2026 Nikol Ivanova. All rights reserved.
