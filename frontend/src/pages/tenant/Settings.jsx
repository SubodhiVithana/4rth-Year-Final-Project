import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { User, Globe, Shield, Users, Loader2, Save, Mail, Building, Key, Calendar } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../lib/auth';
import { useI18n, languageNames } from '../../lib/i18n';

const API = `${import.meta.env.VITE_BACKEND_URL}/api`;

export default function Settings() {
  const { tenantId } = useParams();
  const { user, tenant } = useAuth();
  const { t, language, setLanguage, languages } = useI18n();
  
  const [name, setName] = useState(user?.name || '');
  const [saving, setSaving] = useState(false);
  const [tenantUsers, setTenantUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  useEffect(() => {
    if (user?.role === 'admin') {
      fetchUsers();
    }
  }, [tenantId, user]);

  const fetchUsers = async () => {
    setLoadingUsers(true);
    try {
      const response = await axios.get(`${API}/tenant/${tenantId}/users`);
      setTenantUsers(response.data.users || []);
    } catch (error) {
      console.error('Failed to fetch users');
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!name || name.trim() === '') {
      toast.error('Name cannot be empty');
      return;
    }
    
    setSaving(true);
    try {
      const params = new URLSearchParams();
      params.append('name', name.trim());
      if (language) params.append('language', language);
      
      const response = await axios.put(`${API}/user/profile?${params.toString()}`);
      if (response.data) {
        toast.success('Profile updated successfully!');
      }
    } catch (error) {
      console.error('Profile update error:', error);
      toast.error(error.response?.data?.detail || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6" data-testid="settings-page">
      <div>
        <h1 className="text-3xl font-bold text-white">{t('settingsTitle')}</h1>
        <p className="text-slate-400 mt-1">{t('updateProfileInfo')}</p>
      </div>

      <Tabs defaultValue="profile" className="space-y-6">
        <TabsList className="bg-slate-900 border border-slate-800">
          <TabsTrigger value="profile" className="data-[state=active]:bg-cyan-600">
            <User className="w-4 h-4 mr-2" />
            {t('profile')}
          </TabsTrigger>
          <TabsTrigger value="language" className="data-[state=active]:bg-cyan-600">
            <Globe className="w-4 h-4 mr-2" />
            {t('language')}
          </TabsTrigger>
          <TabsTrigger value="security" className="data-[state=active]:bg-cyan-600">
            <Shield className="w-4 h-4 mr-2" />
            {t('security')}
          </TabsTrigger>
          {user?.role === 'admin' && (
            <TabsTrigger value="users" className="data-[state=active]:bg-cyan-600">
              <Users className="w-4 h-4 mr-2" />
              {t('teamMembers')}
            </TabsTrigger>
          )}
        </TabsList>

        {/* Profile Tab - Full Width Layout */}
        <TabsContent value="profile">
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Profile Information Card */}
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <User className="w-5 h-5 text-cyan-400" />
                  {t('yourProfile')}
                </CardTitle>
                <CardDescription>{t('updateProfileInfo')}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-slate-300">{t('name')}</Label>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="bg-slate-800 border-slate-700 text-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-slate-300">{t('email')}</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <Input
                      value={user?.email || ''}
                      disabled
                      className="bg-slate-800 border-slate-700 text-slate-400 pl-10"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-slate-300">{t('role')}</Label>
                    <Input
                      value={user?.role || ''}
                      disabled
                      className="bg-slate-800 border-slate-700 text-slate-400 capitalize"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-slate-300">{t('registrationNumber')}</Label>
                    <Input
                      value={user?.registration_no || ''}
                      disabled
                      className="bg-slate-800 border-slate-700 text-slate-400 font-mono text-sm"
                    />
                  </div>
                </div>
                <Button
                  onClick={handleSaveProfile}
                  disabled={saving}
                  className="w-full bg-cyan-600 hover:bg-cyan-500 mt-4"
                >
                  {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                  {saving ? t('saving') : t('saveChanges')}
                </Button>
              </CardContent>
            </Card>

            {/* Company Information Card */}
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Building className="w-5 h-5 text-emerald-400" />
                  {t('companyName')}
                </CardTitle>
                <CardDescription>{t('updateProfileInfo')}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-slate-300">{t('companyName')}</Label>
                  <Input
                    value={tenant?.company_name || 'N/A'}
                    disabled
                    className="bg-slate-800 border-slate-700 text-slate-400"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-slate-300">{t('industry')}</Label>
                    <Input
                      value={tenant?.industry || 'N/A'}
                      disabled
                      className="bg-slate-800 border-slate-700 text-slate-400"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-slate-300">{t('region')}</Label>
                    <Input
                      value={tenant?.region || 'N/A'}
                      disabled
                      className="bg-slate-800 border-slate-700 text-slate-400"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-slate-300">{t('registrationNumber')}</Label>
                  <div className="relative">
                    <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <Input
                      value={tenant?.registration_no || 'N/A'}
                      disabled
                      className="bg-slate-800 border-slate-700 text-slate-400 font-mono pl-10"
                    />
                  </div>
                </div>
                <div className="p-4 bg-slate-800 rounded-lg mt-4">
                  <div className="flex items-center gap-2 text-slate-400 text-sm">
                    <Calendar className="w-4 h-4" />
                    <span>{t('accountCreated')}: {tenant?.created_at ? new Date(tenant.created_at).toLocaleDateString() : 'N/A'}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Language Tab - Full Width */}
        <TabsContent value="language">
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Globe className="w-5 h-5 text-purple-400" />
                Language Preference
              </CardTitle>
              <CardDescription>Choose your preferred language for the interface</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                {languages.map((lang) => (
                  <Button
                    key={lang}
                    variant={language === lang ? 'default' : 'outline'}
                    onClick={() => setLanguage(lang)}
                    className={`h-16 flex flex-col gap-1 ${language === lang 
                      ? 'bg-cyan-600 hover:bg-cyan-500 border-cyan-500' 
                      : 'border-slate-700 text-white hover:bg-slate-800'}`}
                  >
                    <span className="text-lg">{languageNames[lang]}</span>
                    <span className="text-xs opacity-70">{lang.toUpperCase()}</span>
                  </Button>
                ))}
              </div>
              <div className="mt-6 p-4 bg-slate-800 rounded-lg">
                <p className="text-slate-400 text-sm">
                  Your language preference will be saved and applied across all pages. 
                  Some content may not be fully translated yet.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security Tab - Full Width */}
        <TabsContent value="security">
          <div className="grid lg:grid-cols-2 gap-6">
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Shield className="w-5 h-5 text-amber-400" />
                  Authentication Method
                </CardTitle>
                <CardDescription>Your account security settings</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 bg-emerald-950/30 border border-emerald-500/30 rounded-lg">
                  <h4 className="text-emerald-400 font-medium mb-2 flex items-center gap-2">
                    <Shield className="w-4 h-4" />
                    Zero-Knowledge Proof Authentication
                  </h4>
                  <p className="text-slate-400 text-sm">
                    Your account uses cryptographic key-pair authentication. This ensures 
                    your identity can be verified without exposing sensitive credentials.
                  </p>
                </div>
                <div className="p-4 bg-slate-800 rounded-lg">
                  <h4 className="text-white font-medium mb-2">Security Features</h4>
                  <ul className="space-y-2 text-sm text-slate-400">
                    <li className="flex items-center gap-2">
                      <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
                      End-to-end encrypted data transmission
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
                      6-hour session duration
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
                      Multi-tenant data isolation
                    </li>
                  </ul>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-white">Key Recovery</CardTitle>
                <CardDescription>Lost your private key? Request a new one</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 bg-amber-950/30 border border-amber-500/30 rounded-lg">
                  <h4 className="text-amber-400 font-medium mb-2">Important Notice</h4>
                  <p className="text-slate-400 text-sm">
                    If you lose your private key, you'll need to go through the recovery 
                    process which includes email verification. Your old key will be invalidated.
                  </p>
                </div>
                <Button
                  variant="outline"
                  className="w-full border-amber-500/50 text-amber-400 hover:bg-amber-500/20"
                  onClick={() => window.location.href = '/auth'}
                >
                  <Key className="mr-2 h-4 w-4" />
                  Re-issue Private Key
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Users Tab (Admin only) - Full Width */}
        {user?.role === 'admin' && (
          <TabsContent value="users">
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Users className="w-5 h-5 text-purple-400" />
                    Team Members
                  </CardTitle>
                  <CardDescription>Manage users in your organization</CardDescription>
                </div>
                <div className="text-slate-400 text-sm">
                  {tenantUsers.length} user{tenantUsers.length !== 1 ? 's' : ''}
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {loadingUsers ? (
                  <div className="py-8 text-center text-slate-500">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
                    Loading users...
                  </div>
                ) : tenantUsers.length === 0 ? (
                  <div className="py-8 text-center text-slate-500">
                    <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    No users found
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow className="border-slate-800 hover:bg-transparent">
                        <TableHead className="text-slate-400">Name</TableHead>
                        <TableHead className="text-slate-400">Email</TableHead>
                        <TableHead className="text-slate-400">Role</TableHead>
                        <TableHead className="text-slate-400">Status</TableHead>
                        <TableHead className="text-slate-400">Joined</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {tenantUsers.map((u) => (
                        <TableRow key={u.id} className="border-slate-800">
                          <TableCell className="text-white font-medium">{u.name}</TableCell>
                          <TableCell className="text-slate-300">{u.email}</TableCell>
                          <TableCell>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              u.role === 'admin' 
                                ? 'bg-purple-500/20 text-purple-400' 
                                : 'bg-slate-500/20 text-slate-400'
                            }`}>
                              {u.role}
                            </span>
                          </TableCell>
                          <TableCell>
                            <span className="px-2 py-1 rounded-full text-xs font-medium bg-emerald-500/20 text-emerald-400">
                              Active
                            </span>
                          </TableCell>
                          <TableCell className="text-slate-500">
                            {u.created_at ? new Date(u.created_at).toLocaleDateString() : 'N/A'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
