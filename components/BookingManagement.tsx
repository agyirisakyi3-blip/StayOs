import React, { useState, useMemo } from 'react';
import {
  Calendar,
  Search,
  Plus,
  X,
  Filter,
  ChevronDown,
  CheckCircle,
  XCircle,
  Clock,
  User,
  Bed,
  MapPin,
  Mail,
  Smartphone,
  Moon,
  AlertCircle,
  Users as UsersIcon,
  CreditCard,
} from 'lucide-react';
import { Booking, Guest, Room, RoomCategory, RoomStatus } from '../types';
import BookingForm from './BookingForm';

interface BookingManagementProps {
  bookings: Booking[];
  guests: Guest[];
  rooms: Room[];
  categories: RoomCategory[];
  onNewBooking: (booking: Booking, newGuest?: Guest) => void;
  onUpdateStatus: (bookingId: string, status: Booking['status']) => void;
}

type FilterStatus = 'all' | 'confirmed' | 'checked-in' | 'checked-out' | 'cancelled' | 'queued';

const STATUS_CONFIG: Record<string, { label: string; color: string; dot: string }> = {
  confirmed: { label: 'Confirmed', color: 'bg-indigo-50 text-indigo-700 border-indigo-200', dot: 'bg-indigo-500' },
  'checked-in': { label: 'Checked In', color: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  'checked-out': { label: 'Checked Out', color: 'bg-slate-50 text-slate-600 border-slate-200', dot: 'bg-slate-400' },
  cancelled: { label: 'Cancelled', color: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-500' },
  queued: { label: 'Queued', color: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-400' },
};

const BookingManagement: React.FC<BookingManagementProps> = ({
  bookings,
  guests,
  rooms,
  categories,
  onNewBooking,
  onUpdateStatus,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const [showNewBooking, setShowNewBooking] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filteredBookings = useMemo(() => {
    return bookings.filter(b => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      const guest = guests.find(g => g.id === b.guestId);
      const room = rooms.find(r => r.id === b.roomId);
      return (
        guest?.name.toLowerCase().includes(q) ||
        room?.number.toLowerCase().includes(q) ||
        b.id.toLowerCase().includes(q)
      );
    });
  }, [bookings, guests, rooms, searchQuery, statusFilter]);

  const getGuest = (id: string) => guests.find(g => g.id === id);
  const getRoom = (id: string) => rooms.find(r => r.id === id);
  const getCategory = (roomId: string) => {
    const room = rooms.find(r => r.id === roomId);
    return room ? categories.find(c => c.id === room.categoryId) : undefined;
  };

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { all: bookings.length };
    ['confirmed', 'checked-in', 'checked-out', 'cancelled', 'queued'].forEach(s => {
      counts[s] = bookings.filter(b => b.status === s).length;
    });
    return counts;
  }, [bookings]);

  const handleQuickAction = (booking: Booking, action: 'check-in' | 'check-out' | 'cancel') => {
    const statusMap: Record<string, Booking['status']> = {
      'check-in': 'checked-in',
      'check-out': 'checked-out',
      cancel: 'cancelled',
    };
    onUpdateStatus(booking.id, statusMap[action]);
  };

  const today = new Date().toISOString().split('T')[0];
  const isTodayOrPast = (date: string) => date <= today;

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-white">Booking Management</h2>
          <p className="text-sm text-slate-400 mt-1">{bookings.length} total reservations</p>
        </div>
        <button
          onClick={() => setShowNewBooking(true)}
          className="px-6 py-3 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-700 transition-all flex items-center gap-2 shadow-lg shadow-indigo-900/20"
        >
          <Plus size={18} />
          New Booking
        </button>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {(['all', 'confirmed', 'checked-in', 'checked-out', 'cancelled', 'queued'] as FilterStatus[]).map(status => (
          <button
            key={status}
            onClick={() => setStatusFilter(status)}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all shrink-0 ${
              statusFilter === status
                ? 'bg-white text-slate-900 shadow-md'
                : 'bg-white/5 text-slate-400 hover:bg-white/10'
            }`}
          >
            {status === 'all' ? 'All' : STATUS_CONFIG[status]?.label || status}
            <span className={`ml-2 px-1.5 py-0.5 rounded-md text-[10px] ${
              statusFilter === status ? 'bg-slate-100 text-slate-500' : 'bg-white/10 text-slate-500'
            }`}>
              {statusCounts[status] || 0}
            </span>
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
        <input
          type="text"
          placeholder="Search by guest name, room number, or booking ID..."
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className="w-full pl-12 pr-4 py-3.5 bg-white/5 border border-white/10 rounded-2xl text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500/30"
        />
      </div>

      {/* Booking List */}
      <div className="space-y-3">
        {filteredBookings.length === 0 ? (
          <div className="text-center py-16">
            <Calendar size={48} className="mx-auto mb-4 text-slate-600" />
            <p className="text-slate-400 font-bold text-lg mb-1">No bookings found</p>
            <p className="text-slate-500 text-sm">
              {searchQuery || statusFilter !== 'all' ? 'Try adjusting your filters' : 'Create your first reservation to get started'}
            </p>
          </div>
        ) : (
          filteredBookings.map(booking => {
            const guest = getGuest(booking.guestId);
            const room = getRoom(booking.roomId);
            const category = getCategory(booking.roomId);
            const statusCfg = STATUS_CONFIG[booking.status] || STATUS_CONFIG.queued;
            const isExpanded = expandedId === booking.id;
            const canCheckIn = booking.status === 'confirmed' && isTodayOrPast(booking.checkIn);
            const canCheckOut = booking.status === 'checked-in';
            const canCancel = booking.status === 'confirmed' || booking.status === 'queued';

            return (
              <div
                key={booking.id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-all"
              >
                {/* Main Row */}
                <div
                  className="p-5 flex items-center gap-4 cursor-pointer"
                  onClick={() => setExpandedId(isExpanded ? null : booking.id)}
                >
                  {/* Guest Avatar */}
                  <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center font-black text-lg shrink-0">
                    {guest?.name?.charAt(0) || '?'}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="font-bold text-slate-800 truncate">{guest?.name || 'Unknown Guest'}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusCfg.color}`}>
                        <span className={`inline-block w-1.5 h-1.5 rounded-full ${statusCfg.dot} mr-1 align-middle`} />
                        {statusCfg.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <Bed size={12} />
                        Room {room?.number || '—'}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar size={12} />
                        {booking.checkIn} → {booking.checkOut}
                      </span>
                      <span className="flex items-center gap-1">
                        <UsersIcon size={12} />
                        {booking.guestsCount}
                      </span>
                    </div>
                  </div>

                  {/* Total */}
                  <div className="text-right shrink-0">
                    <p className="text-lg font-black text-slate-800">${booking.totalPrice}</p>
                    <p className="text-[10px] text-slate-400 font-medium">{booking.source}</p>
                  </div>

                  {/* Quick Actions */}
                  <div className="flex gap-1.5 shrink-0" onClick={e => e.stopPropagation()}>
                    {canCheckIn && (
                      <button
                        onClick={() => handleQuickAction(booking, 'check-in')}
                        className="px-3 py-2 bg-emerald-50 text-emerald-700 rounded-xl hover:bg-emerald-100 transition-colors text-[10px] font-bold uppercase tracking-wider flex items-center gap-1"
                        title="Check In"
                      >
                        <CheckCircle size={14} /> In
                      </button>
                    )}
                    {canCheckOut && (
                      <button
                        onClick={() => handleQuickAction(booking, 'check-out')}
                        className="px-3 py-2 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 transition-colors text-[10px] font-bold uppercase tracking-wider flex items-center gap-1"
                        title="Check Out"
                      >
                        <Clock size={14} /> Out
                      </button>
                    )}
                    {canCancel && (
                      <button
                        onClick={() => handleQuickAction(booking, 'cancel')}
                        className="px-3 py-2 bg-rose-50 text-rose-600 rounded-xl hover:bg-rose-100 transition-colors text-[10px] font-bold uppercase tracking-wider flex items-center gap-1"
                        title="Cancel"
                      >
                        <XCircle size={14} />
                      </button>
                    )}
                  </div>

                  <ChevronDown
                    size={18}
                    className={`text-slate-300 transition-transform shrink-0 ${isExpanded ? 'rotate-180' : ''}`}
                  />
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="px-5 pb-5 pt-0 border-t border-slate-100">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
                      <div className="p-3 bg-slate-50 rounded-xl">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Guest Contact</p>
                        <div className="space-y-1">
                          <p className="text-xs text-slate-700 flex items-center gap-1.5">
                            <Mail size={12} className="text-slate-400" /> {guest?.email || '—'}
                          </p>
                          <p className="text-xs text-slate-700 flex items-center gap-1.5">
                            <Smartphone size={12} className="text-slate-400" /> {guest?.phone || '—'}
                          </p>
                          <p className="text-xs text-slate-700 flex items-center gap-1.5">
                            <MapPin size={12} className="text-slate-400" /> {guest?.location || '—'}
                          </p>
                        </div>
                      </div>

                      <div className="p-3 bg-slate-50 rounded-xl">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Room Details</p>
                        <div className="space-y-1">
                          <p className="text-xs text-slate-700 font-bold">Room {room?.number}</p>
                          <p className="text-xs text-slate-500">{category?.name} — Floor {room?.floor}</p>
                          <p className="text-xs text-slate-500">{category?.basePrice && `$${category.basePrice}/night`}</p>
                        </div>
                      </div>

                      <div className="p-3 bg-slate-50 rounded-xl">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Stay Duration</p>
                        <div className="space-y-1">
                          <p className="text-xs text-slate-700">
                            <span className="font-bold">{booking.checkIn}</span> → <span className="font-bold">{booking.checkOut}</span>
                          </p>
                          <p className="text-xs text-slate-500">
                            {Math.ceil((new Date(booking.checkOut).getTime() - new Date(booking.checkIn).getTime()) / (86400000))} night(s)
                          </p>
                          <p className="text-xs text-slate-500">{booking.guestsCount} guest(s)</p>
                        </div>
                      </div>

                      <div className="p-3 bg-slate-50 rounded-xl">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Booking Info</p>
                        <div className="space-y-1">
                          <p className="text-xs text-slate-700">ID: <span className="font-mono text-[10px]">{booking.id}</span></p>
                          <p className="text-xs text-slate-700">Source: {booking.source}</p>
                          <p className="text-lg font-black text-indigo-700">${booking.totalPrice}</p>
                        </div>
                      </div>
                    </div>

                    {booking.specialRequests && (
                      <div className="mt-4 p-3 bg-indigo-50 rounded-xl">
                        <p className="text-[10px] font-black text-indigo-500 uppercase tracking-widest mb-1">Special Requests</p>
                        <p className="text-sm text-indigo-900">{booking.specialRequests}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* New Booking Modal (inline within page) */}
      {showNewBooking && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
          <div className="bg-white w-full max-w-lg rounded-[40px] shadow-2xl overflow-hidden">
            <div className="bg-indigo-600 px-8 py-6 flex items-center justify-between text-white">
              <h2 className="text-xl font-black flex items-center gap-3">
                <Calendar size={24} />
                Reservation Terminal
              </h2>
              <button
                onClick={() => setShowNewBooking(false)}
                className="p-2 hover:bg-white/10 rounded-xl transition-colors"
                aria-label="Close"
              >
                <X size={28} />
              </button>
            </div>
            <BookingForm
              rooms={rooms}
              guests={guests}
              allBookings={bookings}
              categories={categories}
              onClose={() => setShowNewBooking(false)}
              onSubmit={({ booking, newGuest }) => {
                onNewBooking(booking, newGuest);
                setShowNewBooking(false);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default BookingManagement;
