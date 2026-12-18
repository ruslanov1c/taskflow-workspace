# TaskFlow Workspace

Project: TaskFlow – Modern CRUD Task Management Web Application

Build a modern, professional, fully responsive Task Management web application called TaskFlow.

The application should provide a clean, intuitive interface that allows users to create, view, edit, delete, organize, filter, and track their daily tasks efficiently.

1. Design & UI/UX Requirements

Create a premium SaaS-style dashboard inspired by modern applications such as Linear, Notion, and ClickUp.

Design direction:

Clean, minimalistic, modern interface.

Professional dashboard layout.

Light theme with a soft neutral background.

Primary color: Indigo / Blue (#6366F1).

White cards with subtle shadows.

Rounded corners (10–14px).

Modern typography using Inter or a similar font.

Consistent spacing and visual hierarchy.

Smooth hover effects and micro-interactions.

Responsive design for desktop, tablet, and mobile.

Use Lucide icons consistently throughout the application.

2. Main Dashboard Layout

Create a dashboard with the following structure:

Sidebar Navigation

Application logo and name: TaskFlow.

Dashboard

All Tasks

My Tasks

In Progress

Completed

Overdue

Settings

The sidebar should be collapsible on desktop and transform into a mobile navigation drawer on smaller screens.

Top Navigation Bar

Page title and breadcrumb.

Global search input.

Notification icon.

User profile avatar.

User dropdown menu.

3. Dashboard Overview

Display four statistics cards at the top:

Total Tasks

Pending Tasks

In Progress Tasks

Completed Tasks

Each card should include:

Relevant Lucide icon.

Large numerical value.

Descriptive label.

Subtle color-coded background.

Optional percentage change indicator.

Below the statistics, display:

Recent Tasks section.

Task completion progress chart.

Tasks grouped by priority.

Upcoming deadlines.

4. Task Management – CRUD Functionality

Implement complete CRUD functionality.

Create Task

Add a prominent "Create New Task" button.

When clicked, open a modern modal or slide-over form containing:

Task Title (required).

Description.

Category / Project.

Priority:

Low

Medium

High

Urgent

Status:

To Do

In Progress

Review

Completed

Start Date.

Due Date.

Assignee.

Tags.

Include form validation and clear error messages.

Read Tasks

Display tasks in a clean and organized table or list.

Table columns:

Checkbox

Task Title

Category

Priority

Status

Due Date

Assignee

Actions

Use colored badges for task priorities and statuses.

Update Task

Allow users to:

Edit task details.

Change status directly from the task list.

Update priority.

Change due dates.

Edit descriptions and categories.

Open an editable modal when the user clicks the Edit action.

Delete Task

Allow users to delete tasks using a confirmation dialog.

Display a success toast after deletion.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/ac2372a3-51f9-5f1f-b3c6-88378d1e46b1).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
