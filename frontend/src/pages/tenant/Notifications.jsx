import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../../components/ui/dialog';
import { Checkbox } from '../../components/ui/checkbox';
import { Badge } from '../../components/ui/badge';
import { Slider } from '../../components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { 
  Inbox, Send, PenSquare, Trash2, Loader2, Mail, MailOpen, 
  RefreshCw, ArrowLeft, Download, Reply, Shield, Boxes,
  MessageSquare, Lock, Clock, User, ChevronRight, RotateCcw, X, Building
} from 'lucide-react';
import { toast } from 'sonner';
import { jsPDF } from 'jspdf';
import { useI18n } from '../../lib/i18n';

const API = `${import.meta.env.VITE_BACKEND_URL}/api`;

export default function Notifications() {
  const { tenantId } = useParams();
  const { t } = useI18n();
  
  const [activeTab, setActiveTab] = useState('inbox');
  const [loading, setLoading] = useState(false);
  const [inbox, setInbox] = useState([]);
  const [sent, setSent] = useState([]);
  const [bin, setBin] = useState([]);
  const [users, setUsers] = useState([]);
  const [bundles, setBundles] = useState([]);
  
  // Selected message
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [showDetail, setShowDetail] = useState(false);
  
  // Compose state
  const [composing, setComposing] = useState(false);
  const [composeData, setComposeData] = useState({
    recipients: [],
    subject: '',
    message: '',
    attachBundle: false,
    selectedBundle: null,
    applyDP: false,
    epsilon: 1.0
  });
  const [sending, setSending] = useState(false);

  useEffect(() => {
    fetchNotifications();
    fetchUsers();
    fetchBundles();
  }, [tenantId]);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const [inboxRes, sentRes, binRes] = await Promise.all([
        axios.get(`${API}/tenant/${tenantId}/notifications`),
        axios.get(`${API}/tenant/${tenantId}/notifications/sent`),
        axios.get(`${API}/tenant/${tenantId}/notifications/bin`)
      ]);
      setInbox(inboxRes.data.notifications || []);
      setSent(sentRes.data.notifications || []);
      setBin(binRes.data.notifications || []);
    } catch (error) {
      console.error('Failed to fetch notifications');
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      // Fetch all companies/users across the platform
      const response = await axios.get(`${API}/tenant/${tenantId}/all-companies`);
      setUsers(response.data.users || []);
    } catch (error) {
      console.error('Failed to fetch users');
      // Fallback to tenant users if all-companies fails
      try {
        const fallbackRes = await axios.get(`${API}/tenant/${tenantId}/users`);
        setUsers(fallbackRes.data.users || []);
      } catch (e) {
        console.error('Fallback also failed');
      }
    }
  };

  const fetchBundles = async () => {
    try {
      const response = await axios.get(`${API}/tenant/${tenantId}/combo-engine/saved-bundles`);
      setBundles(response.data.bundles || []);
    } catch (error) {
      // Bundles endpoint might not exist, that's okay
    }
  };

  const markAsRead = async (notificationId) => {
    try {
      await axios.put(`${API}/tenant/${tenantId}/notifications/${notificationId}/read`);
      fetchNotifications();
    } catch (error) {
      console.error('Failed to mark as read');
    }
  };

  const moveToTrash = async (notificationId) => {
    try {
      await axios.put(`${API}/tenant/${tenantId}/notifications/${notificationId}/delete`);
      toast.success('Moved to bin');
      setShowDetail(false);
      fetchNotifications();
    } catch (error) {
      toast.error('Failed to delete');
    }
  };

  const restoreFromBin = async (notificationId) => {
    try {
      await axios.put(`${API}/tenant/${tenantId}/notifications/${notificationId}/restore`);
      toast.success('Restored');
      fetchNotifications();
    } catch (error) {
      toast.error('Failed to restore');
    }
  };

  const permanentDelete = async (notificationId) => {
    if (!confirm('Permanently delete this message?')) return;
    try {
      await axios.delete(`${API}/tenant/${tenantId}/notifications/${notificationId}`);
      toast.success('Permanently deleted');
      fetchNotifications();
    } catch (error) {
      toast.error('Failed to delete');
    }
  };

  const openMessage = (message) => {
    setSelectedMessage(message);
    setShowDetail(true);
    if (!message.read) {
      markAsRead(message.id);
    }
  };

  const handleSendMessage = async () => {
    if (composeData.recipients.length === 0) {
      toast.error('Please select at least one recipient');
      return;
    }
    if (!composeData.subject.trim()) {
      toast.error('Please enter a subject');
      return;
    }

    setSending(true);
    try {
      const payload = {
        recipients: composeData.recipients,
        subject: composeData.subject,
        message: composeData.message,
        type: composeData.attachBundle 
          ? (composeData.applyDP ? 'bundle_dp' : 'bundle') 
          : 'text',
        bundle_data: composeData.attachBundle ? composeData.selectedBundle : null,
        dp_applied: composeData.applyDP,
        dp_settings: composeData.applyDP ? { epsilon: composeData.epsilon } : null
      };

      await axios.post(`${API}/tenant/${tenantId}/notifications/send`, payload);
      
      toast.success('Message sent!');
      setComposeData({
        recipients: [],
        subject: '',
        message: '',
        attachBundle: false,
        selectedBundle: null,
        applyDP: false,
        epsilon: 1.0
      });
      setActiveTab('sent');
      fetchNotifications();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to send');
    } finally {
      setSending(false);
    }
  };

  const toggleRecipient = (userId) => {
    setComposeData(prev => ({
      ...prev,
      recipients: prev.recipients.includes(userId)
        ? prev.recipients.filter(id => id !== userId)
        : [...prev.recipients, userId]
    }));
  };

  const downloadBundlePDF = (bundleData) => {
    if (!bundleData) return;
    
    const doc = new jsPDF();
    let y = 20;
    
    doc.setFontSize(18);
    doc.setTextColor(16, 185, 129);
    doc.text('Bundle Analysis Report', 105, y, { align: 'center' });
    y += 15;
    
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 105, y, { align: 'center' });
    y += 20;
    
    doc.setFontSize(12);
    doc.setTextColor(0);
    doc.text(`Bundle: ${bundleData.antecedent?.join(', ')} → ${bundleData.consequent?.join(', ')}`, 20, y);
    y += 15;
    
    if (bundleData.metrics) {
      doc.text(`Support: ${(bundleData.metrics.support * 100).toFixed(2)}%`, 20, y);
      y += 7;
      doc.text(`Confidence: ${(bundleData.metrics.confidence * 100).toFixed(2)}%`, 20, y);
      y += 7;
      doc.text(`Lift: ${bundleData.metrics.lift?.toFixed(3)}`, 20, y);
      y += 7;
      doc.text(`Transactions: ${bundleData.metrics.transactions}`, 20, y);
      y += 15;
    }
    
    if (bundleData.recommendation) {
      doc.setFontSize(11);
      doc.text('Recommendation:', 20, y);
      y += 7;
      const splitRec = doc.splitTextToSize(bundleData.recommendation, 170);
      doc.setFontSize(10);
      doc.text(splitRec, 20, y);
    }
    
    doc.save('bundle_report.pdf');
    toast.success('PDF downloaded');
  };

  const getMessageIcon = (type, read) => {
    if (type === 'bundle' || type === 'bundle_dp') {
      return <Boxes className={`w-5 h-5 ${type === 'bundle_dp' ? 'text-purple-400' : 'text-emerald-400'}`} />;
    }
    return read 
      ? <MailOpen className="w-5 h-5 text-slate-500" />
      : <Mail className="w-5 h-5 text-cyan-400" />;
  };

  const getUnreadCount = () => inbox.filter(m => !m.read).length;

  const renderMessageList = (messages, showRestore = false) => (
    <div className="space-y-2">
      {messages.length === 0 ? (
        <div className="text-center py-12 text-slate-500">
          <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>No messages</p>
        </div>
      ) : (
        messages.map((msg) => (
          <div
            key={msg.id}
            className={`p-4 rounded-lg cursor-pointer transition-all ${
              !msg.read 
                ? 'bg-slate-800 border border-cyan-500/30 hover:border-cyan-400' 
                : 'bg-slate-800/50 hover:bg-slate-800'
            }`}
            onClick={() => openMessage(msg)}
          >
            <div className="flex items-start gap-3">
              {getMessageIcon(msg.type, msg.read)}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <p className={`font-medium truncate ${!msg.read ? 'text-white' : 'text-slate-300'}`}>
                    {msg.sender_name || 'Unknown'}
                  </p>
                  <span className="text-xs text-slate-500">
                    {new Date(msg.created_at).toLocaleDateString()}
                  </span>
                </div>
                <p className={`text-sm truncate ${!msg.read ? 'text-slate-200' : 'text-slate-400'}`}>
                  {msg.subject}
                </p>
                {msg.message && (
                  <p className="text-xs text-slate-500 truncate mt-1">{msg.message}</p>
                )}
                <div className="flex items-center gap-2 mt-2">
                  {msg.type === 'bundle_dp' && (
                    <Badge className="bg-purple-500/20 text-purple-400 text-xs">
                      <Lock className="w-3 h-3 mr-1" />DP Applied
                    </Badge>
                  )}
                  {msg.type === 'bundle' && (
                    <Badge className="bg-emerald-500/20 text-emerald-400 text-xs">
                      <Boxes className="w-3 h-3 mr-1" />Bundle
                    </Badge>
                  )}
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-600" />
            </div>
            {showRestore && (
              <div className="flex gap-2 mt-3 pt-3 border-t border-slate-700">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={(e) => { e.stopPropagation(); restoreFromBin(msg.id); }}
                  className="border-slate-700 text-emerald-400"
                >
                  <RotateCcw className="w-3 h-3 mr-1" />Restore
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={(e) => { e.stopPropagation(); permanentDelete(msg.id); }}
                  className="border-slate-700 text-red-400"
                >
                  <X className="w-3 h-3 mr-1" />Delete Forever
                </Button>
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );

  return (
    <div className="space-y-6" data-testid="notifications-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">{t('notificationsTitle')}</h1>
          <p className="text-slate-400 mt-1">{t('messagesHub')}</p>
        </div>
        <Button
          variant="outline"
          onClick={fetchNotifications}
          className="border-slate-700 text-white"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          {t('refresh')}
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-slate-900 border border-slate-800">
          <TabsTrigger value="inbox" className="data-[state=active]:bg-cyan-600">
            <Inbox className="w-4 h-4 mr-2" />
            {t('inbox')}
            {getUnreadCount() > 0 && (
              <Badge className="ml-2 bg-red-500 text-white text-xs">{getUnreadCount()}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="sent" className="data-[state=active]:bg-cyan-600">
            <Send className="w-4 h-4 mr-2" />
            {t('sentMessages')}
          </TabsTrigger>
          <TabsTrigger value="compose" className="data-[state=active]:bg-cyan-600">
            <PenSquare className="w-4 h-4 mr-2" />
            {t('compose')}
          </TabsTrigger>
          <TabsTrigger value="bin" className="data-[state=active]:bg-cyan-600">
            <Trash2 className="w-4 h-4 mr-2" />
            {t('bin')}
          </TabsTrigger>
        </TabsList>

        {/* Inbox Tab */}
        <TabsContent value="inbox">
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white">{t('inbox')}</CardTitle>
              <CardDescription>{t('noMessages')}</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-cyan-500" />
                </div>
              ) : (
                renderMessageList(inbox)
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Sent Tab */}
        <TabsContent value="sent">
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white">{t('sentMessages')}</CardTitle>
              <CardDescription>{t('noMessages')}</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-cyan-500" />
                </div>
              ) : (
                renderMessageList(sent)
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Compose Tab */}
        <TabsContent value="compose">
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white">Compose New Message</CardTitle>
              <CardDescription>Send a message or share bundle insights</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Recipients */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-slate-300">To</Label>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setComposeData({ ...composeData, recipients: users.map(u => u.id) })}
                      className="text-cyan-400 hover:text-cyan-300 text-xs h-7"
                    >
                      Select All
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setComposeData({ ...composeData, recipients: [] })}
                      className="text-slate-400 hover:text-slate-300 text-xs h-7"
                    >
                      Clear
                    </Button>
                  </div>
                </div>
                
                {/* Selected Recipients Tags */}
                {composeData.recipients.length > 0 && (
                  <div className="flex flex-wrap gap-2 p-2 bg-slate-800/50 rounded-lg border border-slate-700">
                    {composeData.recipients.length === users.length && users.length > 0 ? (
                      <Badge className="bg-cyan-600 text-white">
                        All Companies ({users.length})
                        <X 
                          className="w-3 h-3 ml-1 cursor-pointer" 
                          onClick={() => setComposeData({ ...composeData, recipients: [] })}
                        />
                      </Badge>
                    ) : (
                      composeData.recipients.map(rid => {
                        const user = users.find(u => u.id === rid);
                        return user ? (
                          <Badge key={rid} variant="secondary" className="bg-slate-700 text-white">
                            {user.company_name || user.name || user.email?.split('@')[0]}
                            <X 
                              className="w-3 h-3 ml-1 cursor-pointer hover:text-red-400" 
                              onClick={() => toggleRecipient(rid)}
                            />
                          </Badge>
                        ) : null;
                      })
                    )}
                  </div>
                )}
                
                {/* Company/User Selection List */}
                <div className="max-h-48 overflow-y-auto bg-slate-800 rounded-lg p-2 space-y-1 border border-slate-700">
                  {users.length === 0 ? (
                    <p className="text-slate-500 text-sm text-center py-4">No registered companies found</p>
                  ) : (
                    users.map((user) => (
                      <div 
                        key={user.id}
                        className={`flex items-center gap-3 p-2 rounded cursor-pointer transition-colors ${
                          composeData.recipients.includes(user.id) 
                            ? 'bg-cyan-600/20 border border-cyan-500/30' 
                            : 'hover:bg-slate-700'
                        }`}
                        onClick={() => toggleRecipient(user.id)}
                      >
                        <Checkbox 
                          checked={composeData.recipients.includes(user.id)}
                          className="border-slate-600"
                        />
                        <Building className="w-4 h-4 text-cyan-500" />
                        <div className="flex-1 min-w-0">
                          <p className="text-white text-sm font-medium truncate">{user.company_name || 'Unknown Company'}</p>
                          <p className="text-slate-400 text-xs truncate">{user.name || user.email} • {user.registration_no || 'N/A'}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  {composeData.recipients.length} of {users.length} companies selected
                </p>
              </div>

              {/* Subject */}
              <div className="space-y-2">
                <Label className="text-slate-300">Subject</Label>
                <Input
                  value={composeData.subject}
                  onChange={(e) => setComposeData({ ...composeData, subject: e.target.value })}
                  placeholder="Enter subject..."
                  className="bg-slate-800 border-slate-700 text-white"
                />
              </div>

              {/* Message */}
              <div className="space-y-2">
                <Label className="text-slate-300">Message</Label>
                <Textarea
                  value={composeData.message}
                  onChange={(e) => setComposeData({ ...composeData, message: e.target.value })}
                  placeholder="Write your message..."
                  className="bg-slate-800 border-slate-700 text-white min-h-[120px]"
                />
              </div>

              {/* Attach Bundle Option */}
              <div className="p-4 bg-slate-800 rounded-lg space-y-4">
                <div className="flex items-center gap-3">
                  <Checkbox 
                    checked={composeData.attachBundle}
                    onCheckedChange={(v) => setComposeData({ ...composeData, attachBundle: v })}
                    className="border-slate-600"
                  />
                  <Label className="text-slate-300 cursor-pointer">
                    Attach Bundle Data
                  </Label>
                </div>

                {composeData.attachBundle && (
                  <div className="space-y-4 pl-6">
                    <div className="space-y-2">
                      <Label className="text-slate-400 text-sm">Select Bundle</Label>
                      <Select 
                        value={composeData.selectedBundle?.id || ''} 
                        onValueChange={(v) => {
                          const bundle = bundles.find(b => b.id === v);
                          setComposeData({ ...composeData, selectedBundle: bundle });
                        }}
                      >
                        <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                          <SelectValue placeholder="Select a bundle..." />
                        </SelectTrigger>
                        <SelectContent className="bg-slate-800 border-slate-700">
                          {bundles.map((b) => (
                            <SelectItem key={b.id} value={b.id} className="text-white">
                              {b.antecedent?.join(', ')} → {b.consequent?.join(', ')}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-slate-500">
                        Note: Run Combo Engine analysis first to have bundles available
                      </p>
                    </div>

                    {/* DP Option */}
                    <div className="flex items-center gap-3">
                      <Checkbox 
                        checked={composeData.applyDP}
                        onCheckedChange={(v) => setComposeData({ ...composeData, applyDP: v })}
                        className="border-slate-600"
                      />
                      <Label className="text-slate-300 cursor-pointer">
                        Apply Differential Privacy
                      </Label>
                    </div>

                    {composeData.applyDP && (
                      <div className="space-y-2 p-3 bg-purple-900/20 rounded border border-purple-500/20">
                        <div className="flex justify-between">
                          <Label className="text-slate-300 text-sm">Privacy Budget (ε)</Label>
                          <span className="text-purple-400 font-mono">{composeData.epsilon.toFixed(1)}</span>
                        </div>
                        <Slider
                          value={[composeData.epsilon]}
                          onValueChange={([v]) => setComposeData({ ...composeData, epsilon: v })}
                          min={0.1}
                          max={2.0}
                          step={0.1}
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Send Button */}
              <Button
                onClick={handleSendMessage}
                disabled={sending}
                className="w-full bg-cyan-600 hover:bg-cyan-500"
              >
                {sending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Send className="w-4 h-4 mr-2" />
                )}
                Send Message
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Bin Tab */}
        <TabsContent value="bin">
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white">Bin</CardTitle>
              <CardDescription>Deleted messages (can be restored)</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-cyan-500" />
                </div>
              ) : (
                renderMessageList(bin, true)
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Message Detail Dialog */}
      <Dialog open={showDetail} onOpenChange={setShowDetail}>
        <DialogContent className="bg-slate-900 border-slate-700 text-white max-w-2xl max-h-[90vh] overflow-y-auto">
          {selectedMessage && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  {getMessageIcon(selectedMessage.type, true)}
                  {selectedMessage.subject}
                </DialogTitle>
                <DialogDescription className="flex items-center gap-4 text-slate-400">
                  <span className="flex items-center gap-1">
                    <User className="w-4 h-4" />
                    {selectedMessage.sender_name}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {new Date(selectedMessage.created_at).toLocaleString()}
                  </span>
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 mt-4">
                {/* DP Badge */}
                {selectedMessage.dp_applied && (
                  <div className="p-3 bg-purple-900/20 border border-purple-500/30 rounded-lg">
                    <div className="flex items-center gap-2 text-purple-400">
                      <Shield className="w-4 h-4" />
                      <span className="text-sm font-medium">Differential Privacy Applied</span>
                      <span className="text-xs text-purple-300">
                        (ε = {selectedMessage.dp_settings?.epsilon || 'N/A'})
                      </span>
                    </div>
                  </div>
                )}

                {/* Message Text */}
                {selectedMessage.message && (
                  <div className="p-4 bg-slate-800 rounded-lg">
                    <p className="text-slate-300 whitespace-pre-wrap">{selectedMessage.message}</p>
                  </div>
                )}

                {/* Bundle Data */}
                {selectedMessage.bundle_data && (
                  <div className="p-4 bg-emerald-900/20 border border-emerald-500/30 rounded-lg space-y-3">
                    <h4 className="font-semibold text-emerald-400 flex items-center gap-2">
                      <Boxes className="w-4 h-4" />
                      Bundle Data
                    </h4>
                    
                    <div className="text-sm">
                      <span className="text-white font-medium">
                        {selectedMessage.bundle_data.antecedent?.join(', ')}
                      </span>
                      <span className="text-slate-500 mx-2">→</span>
                      <span className="text-emerald-400 font-medium">
                        {selectedMessage.bundle_data.consequent?.join(', ')}
                      </span>
                    </div>

                    {selectedMessage.bundle_data.metrics && (
                      <div className="grid grid-cols-4 gap-2 text-center">
                        <div className="p-2 bg-slate-800 rounded">
                          <p className="text-lg font-bold text-cyan-400">
                            {(selectedMessage.bundle_data.metrics.support * 100).toFixed(1)}%
                          </p>
                          <p className="text-xs text-slate-500">Support</p>
                        </div>
                        <div className="p-2 bg-slate-800 rounded">
                          <p className="text-lg font-bold text-emerald-400">
                            {(selectedMessage.bundle_data.metrics.confidence * 100).toFixed(1)}%
                          </p>
                          <p className="text-xs text-slate-500">Confidence</p>
                        </div>
                        <div className="p-2 bg-slate-800 rounded">
                          <p className="text-lg font-bold text-amber-400">
                            {selectedMessage.bundle_data.metrics.lift?.toFixed(2)}
                          </p>
                          <p className="text-xs text-slate-500">Lift</p>
                        </div>
                        <div className="p-2 bg-slate-800 rounded">
                          <p className="text-lg font-bold text-purple-400">
                            {selectedMessage.bundle_data.metrics.transactions}
                          </p>
                          <p className="text-xs text-slate-500">Transactions</p>
                        </div>
                      </div>
                    )}

                    {selectedMessage.bundle_data.recommendation && (
                      <div className="p-3 bg-slate-800 rounded">
                        <p className="text-xs text-slate-400 mb-1">Recommendation:</p>
                        <p className="text-sm text-slate-300">{selectedMessage.bundle_data.recommendation}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <DialogFooter className="mt-6 flex gap-2">
                {selectedMessage.bundle_data && (
                  <Button
                    variant="outline"
                    onClick={() => downloadBundlePDF(selectedMessage.bundle_data)}
                    className="border-slate-700 text-white"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Download PDF
                  </Button>
                )}
                <Button
                  variant="outline"
                  onClick={() => {
                    setComposeData({
                      ...composeData,
                      recipients: [selectedMessage.sender_id],
                      subject: `Re: ${selectedMessage.subject}`
                    });
                    setShowDetail(false);
                    setActiveTab('compose');
                  }}
                  className="border-slate-700 text-white"
                >
                  <Reply className="w-4 h-4 mr-2" />
                  Reply
                </Button>
                <Button
                  variant="outline"
                  onClick={() => moveToTrash(selectedMessage.id)}
                  className="border-red-500/50 text-red-400 hover:bg-red-500/10"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
