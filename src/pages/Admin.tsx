import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import SzaAdminInbox from '../components/SzaAdminInbox';

// Development/private preview must never fall back to the production admin API.
const preview = import.meta.env.DEV || import.meta.env.VITE_PRIVATE_PREVIEW === 'true';
const baseUrl = preview ? '' : String(import.meta.env.VITE_ADMIN_API_BASE_URL || 'https://thebreakpoint-dttn.onrender.com').replace(/\/+$/, '');
const API_URL = baseUrl ? `${baseUrl}/api` : '';

interface ContactSubmission {
    _id: string;
    name: string;
    email: string;
    contact: string;
    subject: string;
    message?: string;
    createdAt: string;
}

const Admin = () => {
    const [adminToken, setAdminToken] = useState('');
    const [section, setSection] = useState<'contacts' | 'sza'>('contacts');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [contacts, setContacts] = useState<ContactSubmission[]>([]);
    const [loadingContacts, setLoadingContacts] = useState(false);

    // Verify a saved session before showing either inbox.
    useEffect(() => {
        if (!API_URL) return;
        const token = localStorage.getItem('adminToken');
        if (!token) return;
        const controller = new AbortController();
        const clearStaleToken = () => {
            if (!controller.signal.aborted && localStorage.getItem('adminToken') === token) {
                localStorage.removeItem('adminToken');
            }
        };
        axios.get(`${API_URL}/admin/verify`, {
            headers: { 'x-auth-token': token }, signal: controller.signal,
        }).then(({ data }) => {
            if (controller.signal.aborted || localStorage.getItem('adminToken') !== token) return;
            if (data.success === true) setAdminToken(token);
            else clearStaleToken();
        }).catch(clearStaleToken);
        return () => controller.abort();
    }, []);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!API_URL) { setError('Admin access is disabled in this preview.'); return; }
        setError('');
        setLoading(true);

        try {
            const response = await axios.post(`${API_URL}/admin/login`, {
                password
            });

            if (response.data.success) {
                localStorage.setItem('adminToken', response.data.token);
                setAdminToken(response.data.token);
                setPassword('');
            }
        } catch {
            setError('Login failed. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!API_URL || !adminToken || section !== 'contacts') return;
        const controller = new AbortController();
        setLoadingContacts(true);
        axios.get(`${API_URL}/admin/contacts`, {
            headers: { 'x-auth-token': adminToken }, signal: controller.signal,
        }).then(({ data }) => {
            if (!controller.signal.aborted && data.success === true) setContacts(data.data);
        }).catch(() => {
            if (!controller.signal.aborted) setError('Failed to fetch contact submissions');
        }).finally(() => {
            if (!controller.signal.aborted) setLoadingContacts(false);
        });
        return () => controller.abort();
    }, [adminToken, section]);

    const handleLogout = useCallback(() => {
        localStorage.removeItem('adminToken');
        setAdminToken('');
        setSection('contacts');
        setContacts([]);
        setError('');
    }, []);

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    if (!adminToken) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-ink-950 px-4">
                <div className="w-full max-w-md">
                    {/* Login Card */}
                    <div className="surface surface-hi bg-ink-900/70 backdrop-blur-xl p-8">
                        <div className="text-center mb-8">
                            <div className="inline-flex items-center justify-center w-16 h-16 bg-ice-300/10 text-ice-300 border hairline rounded-full mb-4">
                                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                </svg>
                            </div>
                            <h1 className="text-3xl font-medium tracking-[-0.02em] text-mist-50 mb-2">Admin Panel</h1>
                            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-mist-700">Enter password to access dashboard</p>
                        </div>

                        <form onSubmit={handleLogin} className="space-y-6">
                            <div>
                                <label htmlFor="password" className="block font-mono text-[10px] uppercase tracking-[0.18em] text-mist-500 mb-2">
                                    Password
                                </label>
                                <input
                                    type="password"
                                    id="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full px-4 py-3.5 bg-ink-950/60 border hairline rounded-xl text-mist-50 placeholder-mist-700 outline-none focus:border-ice-300/50 focus:ring-2 focus:ring-ice-300/15 transition-all"
                                    placeholder="Enter admin password"
                                    required
                                />
                            </div>

                            {error && (
                                <div className="bg-red-500/10 border border-red-500/40 rounded-xl p-3 text-red-300 text-sm">
                                    {error}
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-4 bg-ice-300 text-ink-950 font-medium rounded-full hover:bg-ice-200 focus:outline-none focus:ring-2 focus:ring-ice-300/60 focus:ring-offset-2 focus:ring-offset-ink-950 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {loading ? 'Authenticating...' : 'Login'}
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-ink-950 pt-28 pb-16 px-4">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="flex items-center justify-between mb-8">
                    <div>
                        {/* <h1 className="text-4xl font-bold text-white mb-2">Contact Submissions</h1> */}
                        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-mist-700">
                            {section === 'contacts' ? `${contacts.length} ${contacts.length === 1 ? 'submission' : 'submissions'} total` : 'Admin inbox'}
                        </p>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="px-6 py-3 border hairline bg-ink-900/70 hover:border-ice-300/40 hover:bg-ice-300/[0.06] text-mist-50 text-sm font-medium rounded-full transition-all flex items-center gap-2"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                        Logout
                    </button>
                </div>

                <div role="group" aria-label="Admin inboxes" className="mb-6 flex flex-wrap gap-2">
                    <button type="button" aria-pressed={section === 'contacts'} className={`rounded-full border hairline px-4 py-2 text-sm ${section === 'contacts' ? 'bg-ice-300 text-ink-950' : ''}`} onClick={() => setSection('contacts')}>Contact submissions</button>
                    <button type="button" aria-pressed={section === 'sza'} className={`rounded-full border hairline px-4 py-2 text-sm ${section === 'sza' ? 'bg-ice-300 text-ink-950' : ''}`} onClick={() => setSection('sza')}>Sza enquiries</button>
                </div>

                {section === 'contacts' && error && <p role="alert" className="mb-4 text-red-300">{error}</p>}
                {section === 'sza' ? (
                    <SzaAdminInbox apiUrl={API_URL} token={adminToken} onSessionExpired={handleLogout} />
                ) : loadingContacts ? (
                    <div className="flex items-center justify-center py-20">
                        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-ice-300"></div>
                    </div>
                ) : contacts.length === 0 ? (
                    <div className="surface bg-ink-900/70 backdrop-blur-xl p-12 text-center">
                        <svg className="w-14 h-14 text-mist-700 mx-auto mb-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                        </svg>
                        <h3 className="text-xl font-medium tracking-[-0.01em] text-mist-50 mb-2">No submissions yet</h3>
                        <p className="text-[15px] text-mist-500">Contact form submissions will appear here</p>
                    </div>
                ) : (
                    <div className="surface bg-ink-900/70 backdrop-blur-xl overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="bg-ink-800/60 border-b hairline">
                                        <th className="px-6 py-4 text-left font-mono text-[10px] font-normal text-mist-500 uppercase tracking-[0.18em]">
                                            Name
                                        </th>
                                        <th className="px-6 py-4 text-left font-mono text-[10px] font-normal text-mist-500 uppercase tracking-[0.18em]">
                                            Email
                                        </th>
                                        <th className="px-6 py-4 text-left font-mono text-[10px] font-normal text-mist-500 uppercase tracking-[0.18em]">
                                            Contact
                                        </th>
                                        <th className="px-6 py-4 text-left font-mono text-[10px] font-normal text-mist-500 uppercase tracking-[0.18em]">
                                            Subject
                                        </th>
                                        <th className="px-6 py-4 text-left font-mono text-[10px] font-normal text-mist-500 uppercase tracking-[0.18em]">
                                            Message
                                        </th>
                                        <th className="px-6 py-4 text-left font-mono text-[10px] font-normal text-mist-500 uppercase tracking-[0.18em]">
                                            Date
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[color:var(--line)]">
                                    {contacts.map((contact) => (
                                        <tr key={contact._id} className="hover:bg-ice-300/[0.03] transition-colors">
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="text-sm font-medium text-mist-50">{contact.name}</div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="text-sm text-mist-300/85">{contact.email}</div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="text-sm text-mist-300/85">{contact.contact}</div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="text-sm text-mist-300/85 max-w-xs truncate">{contact.subject}</div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="text-sm text-mist-500 max-w-md truncate">
                                                    {contact.message || <span className="italic text-mist-700">No message</span>}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="text-sm text-mist-500">{formatDate(contact.createdAt)}</div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Admin;
