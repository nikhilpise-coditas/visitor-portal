# User Guide — Interview Visitor Portal

This guide walks each type of user through the portal.

- [1. Signing in](#1-signing-in)
- [2. The screen layout](#2-the-screen-layout)
- [3. Super Admin guide](#3-super-admin-guide)
- [4. HR guide](#4-hr-guide)
- [5. Security Guard guide](#5-security-guard-guide)
- [6. Day view and Calendar (everyone)](#6-day-view-and-calendar-everyone)
- [7. My Account / changing password](#7-my-account--changing-password)
- [8. FAQ & troubleshooting](#8-faq--troubleshooting)

---

## 1. Signing in

1. Open the portal URL (for example `https://visitor-portal.vercel.app`).
2. Enter the **username** and **password** given by your Super Admin and click **Sign in**.
3. You land on **Today's visitors** (the Day view).

> After **5 wrong passwords** your account is locked for 15 minutes. Ask the Super Admin to unlock it or reset your password.
> Sessions last 12 hours; after that you are asked to sign in again.

**First time for the Super Admin:** sign in with `nikhil.pise` / `nikhil@123`, then immediately go to **My Account → Change password**.

## 2. The screen layout

- **Left sidebar** (a **Menu** button on phones): the pages your role can use, your name and role, and **Sign out**.
- **Main area**: the page you selected.

| Menu item | Super Admin | HR | Security |
|---|:-:|:-:|:-:|
| Day View | ✔ | ✔ | ✔ |
| Calendar | ✔ | ✔ | ✔ |
| Schedule Interview | ✔ | ✔ | |
| Users | ✔ | | |
| Activity Log | ✔ | | |
| My Account | ✔ | ✔ | ✔ |

Status colours used everywhere:

| Badge | Meaning |
|---|---|
| **Expected** (turquoise) | Scheduled, not arrived yet |
| **Checked in** (green) | Candidate is inside the office |
| **Checked out** (grey) | Candidate has left |
| **Cancelled** (red) | Visit cancelled by HR / Admin |

---

## 3. Super Admin guide

### 3.1 Add a user
1. Click **Users** → **+ Add user**.
2. Fill in **Full name**, **Username** (e.g. `firstname.lastname`), optional **Email**.
3. Choose the **Role**: *Super Admin*, *HR* or *Security Guard*.
4. Type an initial **Password** (min 8 characters, at least one letter and one number).
5. Click **Add user**. Share the username and password with the person privately and ask them to change the password.

### 3.2 Edit, change role, reset password, deactivate
1. **Users** → **Edit** on the person's row.
2. Change name, email or role. To reset the password, type a new one; leave it blank to keep the old one.
3. Untick **Active** to block the person (e.g. they left the company). They are signed out immediately.
4. Click **Save**.

Notes:
- Users are never deleted, so the history of who did what is kept. Deactivate instead.
- You cannot deactivate yourself or change your own role, and the last Super Admin cannot be removed.
- A **Locked** status means too many wrong passwords. Click **Unlock**.
- Use the role chips (All / Super Admin / HR / Security Guard) and the search box to find people.

### 3.3 Activity log
**Activity Log** lists every sign-in, user change, interview change, check-in/out and upload with the person and time. Use **Older →** / **← Newer** to page through.

### 3.4 Everything else
The Super Admin can also do everything HR and Security can (sections 4 and 5), plus:
- **Delete** a visit permanently (visit page → **Delete**). Use **Cancel visit** for normal cancellations.
- **Delete** a wrongly uploaded ID document.

---

## 4. HR guide

### 4.1 Schedule an interview
1. Click **Schedule Interview** (or **+ Schedule interview** on the Day view / Calendar).
2. **Candidate**: name (required), position, phone, email.
3. **Visit**:
   - **Date of visit**, **Slot start** and **Slot end** (required; end must be after start).
   - **HR point of contact (POC)**: pre-filled with your name, so change it if someone else is the POC.
   - **Interviewer name** (required).
   - **Notes for security / interviewer** (optional), e.g. "Meeting room 3, 2nd floor".
4. Click **Schedule interview**. You are taken to the visit page with "Interview saved".

The visit now appears for Security in the Day view and on the Calendar.

### 4.2 Edit or cancel
- Open the visit (click the candidate's name) → **Edit**, change details → **Save changes**.
- **Cancel visit** marks it Cancelled (only while it is still *Expected*).
- Completed or cancelled visits cannot be edited. The date cannot change once the candidate is checked in.

### 4.3 Track arrival
In the Day view, the **In / Out** column and the status show whether the candidate has arrived or left. Open the visit to see the exact times and which guard checked them in/out.
(HR does not see the candidate's ID documents. Only Security and Super Admin do.)

---

## 5. Security Guard guide

Your home page is **Today's visitors**: everyone expected today, sorted by time. It refreshes automatically every minute.
The **"ID not captured"** note tells you who still needs ID verification.

### 5.1 When a candidate arrives
1. Find the candidate (use the search box if needed) and click **Verify ID & check in** (or click their name).
2. On the visit page, under **Photo ID & photo**, either:
   - **⇪ Upload ID (PDF / image)**: choose the scanned ID PDF (or a JPG/PNG photo of the ID), max 3 MB; **or**
   - **◉ Take photo**: allow camera access when the browser asks, point the camera at the candidate (or their ID card), click **Capture photo**, then **Use this photo** (or **Retake**).
3. The upload appears in the list with a thumbnail. Click **View** to check it.
4. Click **Check in now**. The time and your name are recorded and the status turns **Checked in**.

> Check-in is only possible **on the visit date** and **after an ID/photo is captured**.
> If the candidate is not on the list, ask HR to schedule them first. Security cannot add visitors.

### 5.2 When the candidate leaves
On the Day view click **Check out** on their row (or open the visit → **Check out now**). The exit time is recorded and the status turns **Checked out**.

### 5.3 Camera tips
- The browser will ask "Allow camera?" the first time. Choose **Allow**.
- If you clicked Block by mistake: click the camera/lock icon in the address bar → allow camera → reload.
- If the device has no camera, use **Upload ID** instead.

---

## 6. Day view and Calendar (everyone)

**Day view**
- **← Prev / Today / Next →** or the date box changes the day.
- The cards on top show **Total visits, Expected, Inside office, Checked out, Cancelled**.
- **Search** by candidate, interviewer, POC or position; **filter** by status.
- The page address includes the date (e.g. `/dashboard?date=2026-12-10`), so you can bookmark or share it.

**Calendar**
- Shows the whole month; each day lists visits with coloured dots and a count.
- **← Prev / This month / Next →** to move between months.
- Click any day to open that day's Day view.

## 7. My Account / changing password

**My Account** → **Change password**: enter your current password and the new one twice. Changing it signs you out on other devices.

## 8. FAQ & troubleshooting

| Problem | What to do |
|---|---|
| "Invalid username or password" | Check Caps Lock. After 5 tries the account locks for 15 minutes. Ask the Super Admin. |
| "Your account is deactivated" | Contact the Super Admin. |
| "Your session expired" | Sign in again (sessions last 12 hours or end when an admin changes your account). |
| Check-in button is disabled | Capture the photo ID first, and make sure the visit is for today. |
| "File is too large" | Max 3 MB. Re-scan at lower resolution, or take a webcam photo. |
| "Unsupported file" | Only PDF, JPG, PNG or WEBP files are accepted. |
| Camera does not start | Allow camera permission in the browser; close other apps using the camera; or use Upload ID. |
| A page says "You do not have access" | Your role cannot open that page. Ask the Super Admin if you need it. |
