import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, UserPlus } from 'lucide-react';
import { adminApi, type StaffMember, type StaffRole } from '../adminApi';

interface StaffTabProps {
  currentUserRole: StaffRole;
}

export const StaffTab: React.FC<StaffTabProps> = ({ currentUserRole }) => {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'manager' | 'staff'>('staff');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadStaff = useCallback(async () => {
    try {
      const data = await adminApi.getStaff();
      setStaff(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await adminApi.createStaff({ name, email, password, role });
      setName('');
      setEmail('');
      setPassword('');
      setRole('staff');
      await loadStaff();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create staff account');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (member: StaffMember) => {
    if (member.role === 'owner') return;
    const next = !member.isActive;
    await adminApi.updateStaff(member.membershipId, { isActive: next });
    setStaff((prev) =>
      prev.map((m) => (m.membershipId === member.membershipId ? { ...m, isActive: next } : m))
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div className="lg:col-span-2 bg-white rounded-2xl border border-[#E4E4E7] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E4E4E7]">
          <h2 className="font-display text-[15px] font-bold text-[#18181B]">Team Members</h2>
          <p className="text-[11.5px] text-[#71717A]">
            Staff can manage orders & verify receipts; managers can also edit catalog & settings.
          </p>
        </div>

        {loading ? (
          <div className="py-12 text-center text-[12.5px] text-[#71717A]">Loading staff...</div>
        ) : (
          <div className="divide-y divide-[#F4F4F5]">
            {staff.map((m) => (
              <div
                key={m.membershipId}
                className="px-4 py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-semibold text-[#18181B] truncate">
                      {m.name}
                    </span>
                    <span className="text-[10.5px] font-semibold uppercase px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#18181B]">
                      {m.role}
                    </span>
                  </div>
                  <p className="text-[12px] text-[#71717A] truncate">{m.email}</p>
                </div>

                {m.role !== 'owner' && (
                  <button
                    type="button"
                    onClick={() => handleToggleActive(m)}
                    className={`h-8 px-3 rounded-lg text-[11.5px] font-semibold border cursor-pointer ${
                      m.isActive
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-stone-100 text-stone-500 border-stone-200'
                    }`}
                  >
                    {m.isActive ? 'Active' : 'Disabled'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <form
        onSubmit={handleCreate}
        className="bg-white rounded-2xl border border-[#E4E4E7] p-4 space-y-3 h-fit"
      >
        <h3 className="font-display text-[15px] font-bold text-[#18181B] flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-[#18181B]" />
          Add Staff Account
        </h3>

        <div>
          <label className="block text-[11.5px] font-medium text-[#52525B] mb-1">Name</label>
          <input
            type="text"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Staff name"
            className="w-full h-10 px-3 rounded-xl border border-[#D4D4D8] text-[12.5px]"
          />
        </div>

        <div>
          <label className="block text-[11.5px] font-medium text-[#52525B] mb-1">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="staff@store.my"
            className="w-full h-10 px-3 rounded-xl border border-[#D4D4D8] text-[12.5px]"
          />
        </div>

        <div>
          <label className="block text-[11.5px] font-medium text-[#52525B] mb-1">Password</label>
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Min 8 characters"
            className="w-full h-10 px-3 rounded-xl border border-[#D4D4D8] text-[12.5px]"
          />
        </div>

        <div>
          <label className="block text-[11.5px] font-medium text-[#52525B] mb-1">Role</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as 'manager' | 'staff')}
            className="w-full h-10 px-3 rounded-xl border border-[#D4D4D8] text-[12.5px] bg-white"
          >
            <option value="staff">Staff (Orders & Receipts)</option>
            {currentUserRole === 'owner' && (
              <option value="manager">Manager (Orders, Catalog, Settings)</option>
            )}
          </select>
        </div>

        {error && <p className="text-[11.5px] text-rose-600">{error}</p>}

        <button
          type="submit"
          disabled={saving}
          className="w-full h-10 rounded-xl bg-[#18181B] hover:bg-[#09090B] text-white text-[12.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
        >
          {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          Create Account
        </button>
      </form>
    </div>
  );
};
