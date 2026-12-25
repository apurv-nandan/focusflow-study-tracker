import React, { useEffect, useState } from 'react';
import { FiShield, FiUsers } from 'react-icons/fi';
import { LoadingState } from '@/components/StateFeedback';
import { apiService } from '@/services/api';
import { AuthUser } from '@/types';

const AdminPage: React.FC = () => {
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const res = await apiService.fetchAdminUsers();
      if (!active) return;
      if (res.ok && res.data) {
        setUsers(res.data);
      } else {
        setError(res.errorMessage ?? 'Unable to load users');
      }
      setLoading(false);
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <LoadingState label="Loading admin console..." />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            <FiShield className="h-6 w-6 text-accent" />
            Admin User Directory
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Role-protected overview of registered FocusFlow accounts.
          </p>
        </div>
        <div className="apple-card flex items-center gap-2 px-4 py-2 text-sm">
          <FiUsers className="h-4 w-4 text-accent" />
          <span className="font-semibold">{users.length}</span>
          <span className="text-slate-500">accounts</span>
        </div>
      </div>

      {error ? (
        <div className="apple-card p-6 text-sm text-rose-500">{error}</div>
      ) : (
        <div className="apple-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-medium text-slate-500 uppercase dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Name</th>
                  <th className="px-5 py-3.5">Login ID</th>
                  <th className="px-5 py-3.5">Email</th>
                  <th className="px-5 py-3.5">Role</th>
                  <th className="px-5 py-3.5">Provider</th>
                  <th className="px-5 py-3.5">Last Login</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="px-5 py-3.5 font-medium text-slate-900 dark:text-white">
                      {u.name}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                      {u.loginId}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">{u.email ?? '—'}</td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`rounded-lg px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          u.role === 'admin'
                            ? 'bg-accent-soft text-accent'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs capitalize text-slate-500">
                      {u.authProvider}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPage;
