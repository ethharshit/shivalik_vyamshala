# 📖 User Guide — How to Use the System

A practical guide for each role's daily workflow.

---

## 🎯 Quick Reference

| Role | Login Phone | Where they work | Primary Tasks |
|------|-------------|-----------------|---------------|
| **Admin** | `9999999999` | Web panel | Branches, pricing, all reports, oversight |
| **Manager** | `9000000001` | Web panel | Branch operations, staff, equipment |
| **Receptionist** | `9000000002` | Web panel | Member registration, payments, check-ins |
| **Trainer** | `9000000003` | Web panel | Member training, BMI, diet |
| **Customer** | Any registered phone | Mobile app | Streak, BMI, payments, offers |

> **Login flow:** Enter phone → Receive OTP → Enter OTP → Logged in. In dev mode, OTP is always `123456`.

---

# 👤 Admin Guide

The admin has access to everything across all branches. This is the gym owner's view.

## Daily Workflow

### Morning routine (5 minutes)

1. **Open Dashboard** — see today's stats at a glance
2. Check **Pending Approvals** — new member registrations awaiting your approval
3. Review **Branch Insights** for each branch
4. Check **Feedback Inbox** — respond to any urgent complaints

### Approving New Members

When a receptionist registers a walk-in member, the member starts as "pending". You must approve before they appear in the active list.

```
Sidebar → ⏳ Pending Approvals
→ Click "Review" on any pending member
→ Verify: name, phone, plan, payment received
→ Click "✅ Approve & Activate"
→ Member becomes active, gets welcome WhatsApp (if enabled)
```

### Setting Up Pricing Plans

```
Sidebar → 💰 Pricing
→ Click "+ Add Plan"
→ Fill: Name, Duration (days), Price, Type (regular/quarterly/half-yearly/yearly/guest)
→ Click Save
→ The plan now appears in Receptionist's "Record Payment" dropdown
```

**Important:** Changing a plan's price does NOT affect members who already paid. Their receipts always show the price they paid (price-snapshot pattern).

### Adding Staff Members

```
Sidebar → 👔 Staff
→ Click "+ Add Staff"
→ Fill: Name, Phone, Role (manager/receptionist/trainer), Branch
→ Click Save
```

The staff member can now login with their phone number + OTP `123456` (in dev mode) or the real OTP they receive (in production).

### Managing Quotes Library

The quotes library powers the daily motivation shown in the customer mobile app.

```
Sidebar → 💭 Quotes
→ Click "+ Add Quote"
→ English text + Hindi translation (optional) + Category
→ Save
→ One quote is shown to all customers per day, picked deterministically by date
```

### Reports You Should Check Weekly

```
Sidebar → 📈 Reports
- Revenue Report — see month-over-month growth
- Members Growth — track new joinings
- Attendance Trends — see check-in patterns
```

### Branches Configuration

```
Sidebar → 🏢 Branches
→ Click on a branch → Edit details, change manager, view stats
```

---

# 👔 Manager Guide

A manager runs ONE branch. They see only their branch's data.

## Daily Workflow

### Morning (10 minutes)

1. Open **Dashboard** — your branch's stats
2. **Branch Insights** — yesterday's check-ins, revenue
3. **Feedback Inbox** — respond to overnight complaints
4. **Equipment** — check if anything was reported broken

### Daily Tasks

#### Equipment Tracking

```
Sidebar → 🏋️ Equipment
→ See all equipment in your branch with status
→ Click "Log Service" when something is repaired
→ Change status: working / maintenance / broken
```

If equipment is broken, mark it. The dashboard widget will show this to all staff.

#### Posting Announcements

```
Sidebar → 📢 Announcements
→ Click "+ New Announcement"
→ Pick type: General / Urgent / Event / Closure / Celebration
→ Audience: All / Customers only / Staff only
→ Optional: Set expiry date, pin to top
→ Save → Visible immediately in mobile app
```

**Examples:**
- "Holi celebration on March 8th — discount on annual plans!"
- "Gym closed Sunday March 24 for AC maintenance"
- "New yoga class starting Monday at 7am"

#### Staff Management

```
Sidebar → 👔 Staff
→ See all trainers/receptionists in your branch
→ View their performance: members assigned, weekly workouts logged
→ Add new staff (admin role required for some changes)
```

#### Responding to Feedback

```
Sidebar → 💬 Feedback
→ Filter by status: Open / In Progress / Resolved
→ Click "Respond" on any open feedback
→ Write response → Set status → Save
→ Customer sees your response in their mobile app
```

### Weekly Tasks

#### Branch Insights Review

```
Sidebar → 📊 Branch Insights
- Check trainer performance table — who's logging activity vs not
- Compare this month's revenue vs last month
- Daily check-in trend chart (last 7 days)
- Equipment health
- Open feedback count
```

#### Holiday Planning

```
Sidebar → 📅 Holidays
→ Add upcoming festival closures (Diwali, Holi, etc.)
→ Mark "Notify members" — they get a heads-up notification
→ Important: Holidays don't break member streaks ✓
```

---

# 📋 Receptionist Guide

The receptionist is the frontline staff at the gym counter.

## Daily Workflow

### Opening the gym

1. Login on the front desk computer (`http://your-server:3000`)
2. Open **Dashboard** — see today's expected payments and pending tasks

### Throughout the Day

#### Quick Check-In (most-used feature)

When a member walks in:

```
Sidebar → ⚡ Quick Check-In
→ Type their name / phone / member code in the search box
→ Click "✓ Check-In" on the matching result
→ Done — their streak is updated, you see confirmation with streak count
```

**Tip:** The search is instant (no submit needed). Just start typing.

#### Adding a New Member

When someone signs up at the counter:

```
Sidebar → ➕ Add New Member
→ Fill: Name, Phone, Age, Gender, Height, Weight
→ Select pricing plan
→ Record initial payment (Cash / UPI / Card)
→ Submit → Member is created in "pending" status
→ Wait for admin to approve
```

The receipt is auto-generated. Print or share via WhatsApp.

#### Recording a Payment

For renewals or new payments:

```
Sidebar → ➕ Record Payment
→ Search and select member
→ Choose pricing plan
→ Enter amount (auto-fills from plan price)
→ Payment mode: Cash / UPI / Card
→ Submit → Receipt generated, member's expiry extended
```

#### Selling a Guest Pass

For walk-ins who want to try the gym:

```
Sidebar → 🎟️ Guest Passes
→ Click "+ Sell New Pass"
→ Type: Single Day / Weekly / Trial
→ Guest name + phone
→ Price (auto-fills from pricing plan)
→ Payment mode
→ Optional: "Referred by" if existing member brought them
→ Save
```

If the guest later signs up as a full member, mark their pass as "Converted to Member" — gives the referring member credit (future feature).

#### Locker Assignment

When a member wants to rent a locker:

```
Sidebar → 🔐 Lockers
→ Filter by "Available"
→ Click "Assign" on any free locker
→ Select member + optional expiry date
→ Save
```

To release a locker (when a member leaves or stops paying):

```
Sidebar → 🔐 Lockers
→ Find their locker (filter by "Occupied")
→ Click "Release"
```

### Daily Closing

1. **Today's Collection** — verify cash matches payments recorded
2. Logout

---

# 💪 Trainer Guide

Trainers are assigned to specific members. They manage workouts, BMI, and motivation.

## Daily Workflow

### Morning — My Members Dashboard

```
Sidebar → 💪 My Members
```

This is your main page. It shows:

#### Action Lists (priority order)

1. **⚠️ At Risk** — members whose streak is about to break (didn't come in 1-2 days). **Call them today!**
2. **😴 Inactive 7+ days** — haven't been to gym in a week. Need motivation message.
3. **📊 BMI Pending** — haven't had BMI updated in 30+ days. Schedule them for measurement.
4. **🏆 Top Performers** — highest streaks. Encourage them publicly.

### Daily Tasks

#### Updating BMI for a Member

```
Sidebar → 💪 My Members
→ Click on the member you measured today
→ MemberDetail page → BMI Update section
→ Enter weight + body measurements
→ Save → BMI auto-calculated, history graph updates
```

Best practice: measure all your members once a month.

#### Creating/Updating Diet Chart

```
On member's detail page:
→ Diet Chart tab
→ Add meals: breakfast, mid-morning, lunch, snack, dinner, night
→ Each meal: items + calories + notes
→ Save → Member sees this in their mobile app
```

#### Sending Motivation Message

When you notice a member's streak is at risk or they've been absent:

```
Member detail → Send Message
→ Type personal message
→ Optional: send via WhatsApp too (if enabled)
→ Send
```

The message appears in their mobile app's Messages tab (and WhatsApp if enabled).

#### Logging Exercises

You can log exercises a member did during their session:

```
Member detail → Exercise Log
→ Add exercise: name, sets, reps, weight
→ Add multiple in one session
→ Save → Member sees their workout history in mobile app
```

### Weekly Habits

- Update BMI for 5-10 members each week (rotating)
- Send personal motivation to at-risk members
- Update top performers' diet charts based on progress
- Check leaderboard — your members' rankings

---

# 📱 Customer Guide (Mobile App)

For the gym member using the app.

## First Login

1. Receptionist gives you the app (Play Store / App Store link)
2. Install + Open
3. Enter your registered phone number
4. Receive OTP via WhatsApp/SMS
5. Enter OTP — you're in!

## Home Screen (Dashboard)

What you see:
- **🔥 Streak Pill** (top right) — your current streak with animated flame
- **Quote of the Day** — daily motivation
- **Active Offers** banner — current festival deals
- **Quick stats** — payments due, BMI, days as member

## Daily Check-In

When you arrive at the gym, the receptionist marks you as checked-in. You'll see your streak go up automatically when you next open the app.

## Tabs / Screens

### 📊 My Stats
See your fitness journey over time:
- BMI trend graph
- Weight progress
- Total check-ins
- Best streak ever

### 🏆 Leaderboard
See top members in your branch by streak. Friendly competition!

### 📅 Calendar
Visualize your check-ins for the month. Sundays are auto-rest days (don't break streak).

### 💳 Payments
Your payment history — every receipt with date, amount, and plan.

### 🥗 Diet Chart
Your trainer's diet plan for you (if assigned).

### 📈 BMI Progress
Your BMI history with chart. Updated by trainer.

### 💬 Messages
Personal messages from your trainer — motivation, instructions, reminders.

### 🔔 Notifications
- Membership expiring soon
- New offers
- Branch announcements
- Holiday closures
- Trainer assigned new diet

### 🎁 Offers
Current festival/seasonal deals. Show this screen at reception to claim.

### 📝 Submit Feedback
Have a complaint or suggestion? Submit it here.
- Pick type (general / complaint / suggestion / equipment / staff / cleanliness)
- Rate your experience
- Send anonymously if you prefer
- Admin will respond — see their response in this same screen

### 👤 My Profile
Your personal info: phone, age, gender, height, branch, trainer, expiry date.

## Streak Rules (Important!)

- **Daily check-in extends streak by 1 day**
- **Sundays don't break streak** (gym closed, auto-rest)
- **Festival holidays don't break streak** (admin marks these)
- **If you miss any other day → streak resets to 0**
- **State changes:**
  - 💤 Cold (0 days)
  - 🔥 Active (1-29 days)
  - 🔥 Hot (30+ days)
  - 👑 Legend (90+ days)

## Tips

- Open the app daily — even on rest days — to see your motivation quote
- Aim for 90 days for the 👑 Legend badge
- Tap leaderboard often for healthy competition
- Submit feedback honestly — gym uses it to improve

---

# 🔄 Common Workflows

### "A new member just walked in, wants to join"

1. **Receptionist:** Add Member → Fill details → Pick plan → Take payment → Submit
2. **Receptionist:** Print receipt
3. **Admin:** Pending Approvals → Approve
4. **Admin:** Assign trainer (Edit member → set assigned trainer)
5. **Receptionist:** Optionally assign locker
6. **Member:** Install mobile app → Login → Done!

### "Member complains about broken treadmill"

1. **Member:** Mobile app → Submit Feedback → Type "equipment" → Describe → Submit
2. **Manager/Admin:** Sees it in Feedback Inbox → Investigates → Marks Equipment as "broken"
3. **Manager:** Calls technician → Logs maintenance with cost → Marks as "working" once fixed
4. **Manager:** Responds to feedback → "Fixed, thank you for reporting"
5. **Member:** Sees admin response in mobile app

### "Member is about to miss their gym day (streak at risk)"

1. **System:** Auto-flags member in Trainer's "At Risk" list
2. **Trainer:** Calls/messages them
3. **Receptionist:** Marks check-in when they arrive
4. **Streak:** Continues — saved!

### "Festival is coming up (Diwali)"

1. **Admin/Manager:** Holidays → Add "Diwali" date with description
2. **Admin:** Offers → Add "Diwali Special" offer (e.g., 20% off annual plan)
3. **Manager:** Announcements → "Diwali celebration!"
4. **Members:** See offer + announcement on dashboard
5. **Streak:** Doesn't break for those who can't visit on Diwali ✓

---

*Questions? Check `docs/TROUBLESHOOTING.md` or contact your admin.*
