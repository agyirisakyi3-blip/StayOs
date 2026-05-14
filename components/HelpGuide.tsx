import React, { useState } from 'react';
import {
  Search,
  LayoutDashboard,
  Bed,
  CalendarCheck,
  Users,
  MessageCircle,
  UserCircle2,
  ClipboardList,
  Send,
  Coins,
  BarChart3,
  Shield,
  ShieldAlert,
  Settings,
  BookOpen,
  Utensils,
  Layers,
  ChevronRight,
  MessageSquare,
} from 'lucide-react';

interface HelpSection {
  id: string;
  icon: React.ElementType;
  title: string;
  content: string[];
}

const SECTIONS: HelpSection[] = [
  {
    id: 'getting-started',
    icon: BookOpen,
    title: 'Getting Started',
    content: [
      'Login with your staff email and password assigned by your administrator.',
      'Your role determines what you can see and do. Front Desk staff manage check-ins and guest messaging. Housekeeping handles room status and tasks. Management accesses reports, analytics, and staff management. Admin has full system access including settings.',
      'Use the sidebar to navigate between modules. The notification bell shows pending alerts. Your language can be switched between English and French using the globe icon.',
      'If locked out after 5 failed attempts, wait 15 minutes or contact an administrator.',
    ],
  },
  {
    id: 'dashboard',
    icon: LayoutDashboard,
    title: 'Dashboard',
    content: [
      'The Dashboard shows key performance metrics at a glance: Total Revenue, Occupancy Rate, Guest Rating, and active Operation Tasks.',
      'Each KPI card shows the current value and percentage change compared to the previous month. Hover over cards for visual feedback.',
      'The Direct Bookings Advantage banner highlights commission savings from direct reservations. Click Preview Guest Portal to see the booking experience from a guest\'s perspective.',
      'Recent activity feeds show the latest check-ins, check-outs, and maintenance requests.',
    ],
  },
  {
    id: 'rooms',
    icon: Bed,
    title: 'Rooms',
    content: [
      'The Room Grid displays all rooms color-coded by status: Available (green), Occupied (blue), Cleaning (yellow), Maintenance (red), and Out of Order (gray).',
      'Click a room card to view details. Use the status dropdown to update room state — e.g., change from Cleaning to Available when housekeeping finishes.',
      'Room Categories (Layers icon in sidebar) lets management define room types (Standard, Deluxe, Suite), set base prices, and configure amenities.',
      'Add new rooms via the "Add Room" button. Required fields include room number, category, floor, and base price.',
    ],
  },
  {
    id: 'bookings',
    icon: CalendarCheck,
    title: 'Bookings',
    content: [
      'Create new reservations through the Booking Form. Select a room category, choose check-in/check-out dates, and enter guest details.',
      'The system automatically checks for booking conflicts — double-bookings are prevented with a warning message.',
      'Bookings can be created for existing guests (select from dropdown) or new guests (fill in their details during booking).',
      'After creation, the booking appears in the Booking Form history and notifies Front Desk staff automatically.',
    ],
  },
  {
    id: 'guests',
    icon: Users,
    title: 'Guests',
    content: [
      'The Guest Registry lists all guests with their contact information, nationality, and location.',
      'Click a guest card to view their full profile including booking history and preferences.',
      'Guest data is protected by role-based access control. Front Desk sees masked contact details. Management sees full information.',
      'The Privacy Hub provides tools for consent management, data export, and right-to-erasure (anonymization) for GDPR compliance.',
    ],
  },
  {
    id: 'messaging',
    icon: MessageCircle,
    title: 'Guest Messaging',
    content: [
      'The Messaging Hub lets you communicate with in-house guests directly. Each conversation shows guest name, room number, and last message.',
      'Type your response in the input field and press Enter or click Send. Messages are timestamped and marked as read when opened.',
      'Unread conversations show a badge with the count. Use the search bar to filter conversations by guest name or room number.',
      'Common use cases: fulfilling amenity requests, answering questions about hotel services, coordinating check-out times.',
    ],
  },
  {
    id: 'staff-chat',
    icon: MessageSquare,
    title: 'Staff Chat',
    content: [
      'Staff Chat provides real-time team messaging between all staff members. Conversations sync instantly via WebSocket when the server is running.',
      'The left panel lists all active conversations. Unread messages show a red badge. Search by participant name or message content.',
      'Click a conversation to open it. Type your message and press Enter or click Send. Your messages appear in indigo bubbles on the right.',
      'Each conversation shows participant avatars and online presence indicators when connected via WebSocket.',
    ],
  },
  {
    id: 'staff-directory',
    icon: UserCircle2,
    title: 'Staff Directory',
    content: [
      'The Staff Directory lists all hotel employees with their role, department, status, and contact information.',
      'Use the status indicator to see who is On Duty, Off Duty, or On Break. Click Update Status to change a staff member\'s current availability.',
      'Management can generate Access Keys for secure area entry and manage REST API credentials for integrations.',
      'Add new staff members via the Add Staff button. Fill in their details and assign a role-based permission level.',
    ],
  },
  {
    id: 'tasks',
    icon: ClipboardList,
    title: 'Tasks',
    content: [
      'The Task Board uses a Kanban-style layout with columns: Pending, In Progress, and Completed. Drag tasks between columns (click status buttons).',
      'Tasks are created automatically from guest service requests (e.g., extra towels, maintenance). Staff can also create tasks manually.',
      'Each task shows priority (Low, Medium, High, Critical), assigned staff member, room number, and creation time.',
      'Use task templates to quickly create common task types. Templates can be managed from the task board toolbar.',
    ],
  },
  {
    id: 'inbox',
    icon: Send,
    title: 'Staff Inbox',
    content: [
      'The Staff Inbox shows internal email-style communications sent to staff members.',
      'Emails include system notifications, booking confirmations, and internal memos.',
      'Unread emails are highlighted. Click an email to expand and read its full contents.',
      'The notification badge on the sidebar shows the total count of unread items across all inbox messages.',
    ],
  },
  {
    id: 'menu',
    icon: Utensils,
    title: 'Menu Management',
    content: [
      'The Menu Management module controls room service and dining menu items available to guests.',
      'Add new items with name, description, price, and category. Edit existing items to update pricing or availability.',
      'Menu items appear in the guest-facing Public Booking Portal for room service orders.',
      'Changes take effect immediately for guest-facing portals.',
    ],
  },
  {
    id: 'revenue',
    icon: Coins,
    title: 'Revenue',
    content: [
      'The Revenue page displays financial metrics including total revenue, revenue by room category, and monthly trends.',
      'Charts show revenue breakdowns by category (Standard, Deluxe, Suite) and daily/weekly revenue trends.',
      'All figures are calculated from booking data including room rates, length of stay, and add-on services.',
      'Use this data to identify high-performing room categories and optimize pricing strategies.',
    ],
  },
  {
    id: 'analytics',
    icon: BarChart3,
    title: 'Analytics',
    content: [
      'Analytics provides detailed performance dashboards with occupancy trends, booking patterns, and staff productivity metrics.',
      'Occupancy charts show daily, weekly, and monthly trends. Compare current period vs. previous period.',
      'Booking source tracking shows direct vs. OTA bookings. Staff task completion rates help identify workload distribution.',
      'All charts are interactive — hover for detailed values. Data auto-updates as new bookings and check-ins occur.',
    ],
  },
  {
    id: 'privacy',
    icon: Shield,
    title: 'Data Protection (Privacy Hub)',
    content: [
      'The Privacy Hub manages GDPR and data protection compliance. Five sub-tabs organize different functions.',
      'Overview: KPI cards show total guests, consent rate, open privacy requests, and records nearing retention expiry.',
      'Guest Privacy: View PII with role-based masking. Use Anonymize to permanently erase a guest\'s personal data (right to erasure). Toggle marketing and communication consents.',
      'Consent Management: Full audit table of all guest consent records with grant/revoke history.',
      'Audit Log: Chronological feed of all data access events with color-coded severity.',
      'Data Retention: Configure how long different data types are kept. Set auto-purge policies. Review expiring records.',
    ],
  },
  {
    id: 'security',
    icon: ShieldAlert,
    title: 'Security',
    content: [
      'The Security Dashboard provides three views: Overview, Security Events, and Protection Status.',
      'Overview: Active protections checklist shows 10 security measures (CSP, rate limiting, input sanitization, etc.). Recent events feed shows latest security activity.',
      'Security Events: Full log of authentication attempts, API access denials, and system events. Filter by severity (info, warning, critical).',
      'Protection Status: Three columns summarize Server Security (CORS, CSP, rate limits), Authentication Security (brute force protection, session management, password policy), and Data Protection (encryption, PII masking, consent tracking).',
    ],
  },
  {
    id: 'settings',
    icon: Settings,
    title: 'Settings',
    content: [
      'Settings is available to Admin users only. Manage staff accounts, system configuration, and hotel information.',
      'Staff Management: Add new staff members, delete accounts, and update roles/permissions.',
      'Each staff member has a role (Front Desk, Housekeeping, Management, Admin) that controls access to different parts of the system.',
      'Password resets and account recovery are handled through the Settings panel.',
    ],
  },
];

const HelpGuide: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSection, setActiveSection] = useState<string | null>(null);

  const filtered = SECTIONS.filter(s =>
    s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.content.some(c => c.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const active = SECTIONS.find(s => s.id === activeSection);

  return (
    <div className="flex h-[calc(100vh-12rem)] bg-white rounded-[32px] border border-slate-200 overflow-hidden shadow-sm">
      {/* Sidebar */}
      <div className="w-72 border-r border-slate-100 flex flex-col bg-slate-50/30">
        <div className="p-6 border-b border-slate-100">
          <div className="flex items-center gap-2 mb-4">
            <BookOpen size={20} className="text-indigo-600" />
            <h3 className="text-xl font-black text-slate-800">Help Guide</h3>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="text"
              placeholder="Search topics..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto py-2">
          {filtered.map(section => {
            const Icon = section.icon;
            return (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={`w-full px-4 py-3 flex items-center gap-3 text-left transition-all hover:bg-white/80 ${activeSection === section.id ? 'bg-white shadow-sm border-r-2 border-indigo-500' : ''}`}
              >
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${activeSection === section.id ? 'bg-indigo-50 text-indigo-600' : 'bg-slate-100 text-slate-500'}`}>
                  <Icon size={16} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-bold truncate ${activeSection === section.id ? 'text-indigo-700' : 'text-slate-700'}`}>
                    {section.title}
                  </p>
                </div>
                <ChevronRight size={14} className={`shrink-0 ${activeSection === section.id ? 'text-indigo-400' : 'text-slate-300'}`} />
              </button>
            );
          })}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto bg-white">
        {active ? (
          <div className="p-8 max-w-3xl">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center">
                <active.icon size={24} />
              </div>
              <div>
                <h2 className="text-2xl font-black text-slate-800">{active.title}</h2>
                <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">
                  {active.content.length} topic{active.content.length > 1 ? 's' : ''}
                </p>
              </div>
            </div>

            <div className="space-y-6">
              {active.content.map((paragraph, i) => (
                <div key={i} className="flex gap-4">
                  <div className="w-7 h-7 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
                    <span className="text-xs font-black">{i + 1}</span>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">{paragraph}</p>
                </div>
              ))}
            </div>

            <div className="mt-10 p-6 bg-indigo-50/50 rounded-2xl border border-indigo-100">
              <p className="text-xs text-indigo-600 font-bold uppercase tracking-wider mb-1">Need more help?</p>
              <p className="text-sm text-indigo-900/70">
                Contact your system administrator for advanced assistance or report issues to the support team.
              </p>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-300 p-8">
            <BookOpen size={64} className="mb-4 opacity-10" />
            <p className="font-bold text-slate-400 mb-1">Select a topic</p>
            <p className="text-xs text-slate-300">Choose a topic from the sidebar to learn how to use StayOS</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default HelpGuide;
