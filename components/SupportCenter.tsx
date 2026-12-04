
import { colors } from "@/constants/theme";
import { useAuth } from "@/contexts/AuthContext";
import {
    createSupportTicket,
    sendSupportMessage,
    subscribeToMySupportTickets,
    subscribeToSupportMessages,
    SupportCategory,
    SupportMessage,
    SupportStatus,
    SupportTicket,
} from "@/services/supportApi";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

type Props = { role: "client" | "master"; onBack: () => void };
type ViewMode = "home" | "new" | "list" | "detail";

const categoryLabels: Record<SupportCategory, string> = {
  question: "Ask a question",
  complaint: "Submit a complaint",
  bug: "Report a bug",
};

const statusLabels: Record<SupportStatus, string> = {
  new: "New",
  in_progress: "In progress",
  answered: "Answered",
  closed: "Closed",
};

const statusColors: Record<SupportStatus, string> = {
  new: "#8A8378",
  in_progress: "#B27A36",
  answered: "#477A61",
  closed: "#8A8378",
};

const formatDate = (value: number) =>
  new Date(value).toLocaleString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

function Header({ title, subtitle, onBack }: { title: string; subtitle: string; onBack: () => void }) {
  return (
    <View style={styles.header}>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Go back" onPress={onBack} style={styles.backButton}>
        <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
      </TouchableOpacity>
      <View style={{ flex: 1 }}>
        <Text style={styles.headerTitle}>{title}</Text>
        <Text style={styles.headerSubtitle}>{subtitle}</Text>
      </View>
    </View>
  );
}

function ActionRow({ icon, title, description, onPress }: { icon: React.ComponentProps<typeof Ionicons>["name"]; title: string; description: string; onPress: () => void }) {
  return (
    <TouchableOpacity activeOpacity={0.75} onPress={onPress} style={styles.actionRow}>
      <View style={styles.actionIcon}><Ionicons name={icon} size={21} color={colors.accent} /></View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={styles.actionTitle}>{title}</Text>
        <Text style={styles.muted}>{description}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
    </TouchableOpacity>
  );
}

export default function SupportCenter({ role, onBack }: Props) {
  const { profile } = useAuth();
  const [mode, setMode] = useState<ViewMode>("home");
  const [category, setCategory] = useState<SupportCategory>("question");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [bookingId, setBookingId] = useState("");
  const [relatedUserId, setRelatedUserId] = useState("");
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [messageText, setMessageText] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!profile?.uid) return;
    return subscribeToMySupportTickets(
      profile.uid,
      (items) => { setTickets(items); setLoading(false); },
      (error) => { setLoading(false); Alert.alert("Unable to load requests", error.message); },
    );
  }, [profile?.uid]);

  useEffect(() => {
    if (!selectedTicket) return;
    const latest = tickets.find((ticket) => ticket.id === selectedTicket.id);
    if (latest) setSelectedTicket(latest);
  }, [tickets]);

  useEffect(() => {
    if (mode !== "detail" || !selectedTicket) return;
    return subscribeToSupportMessages(
      selectedTicket.id,
      setMessages,
      (error) => Alert.alert("Chat error", error.message),
    );
  }, [mode, selectedTicket?.id]);

  const goBack = () => {
    if (mode === "detail") { setMode("list"); setMessages([]); return; }
    if (mode !== "home") { setMode("home"); return; }
    onBack();
  };

  const openNew = (nextCategory: SupportCategory) => {
    setCategory(nextCategory);
    setSubject(""); setDescription(""); setBookingId(""); setRelatedUserId("");
    setMode("new");
  };

  const submitTicket = async () => {
    if (!profile?.uid) return;
    if (subject.trim().length < 3 || description.trim().length < 10) {
      Alert.alert("Please complete the form", "Enter a subject (at least 3 characters) and a detailed description (at least 10 characters).");
      return;
    }
    setSubmitting(true);
    try {
      const id = await createSupportTicket({
        userId: profile.uid,
        userRole: role,
        userName: profile.displayName || profile.email || "User",
        category,
        subject: subject.trim(),
        description: description.trim(),
        ...(category === "complaint" ? { bookingId, relatedUserId } : {}),
      });
      const created = {
        id,
        ticketNumber: `GL-${id.slice(0, 8).toUpperCase()}`,
        userId: profile.uid,
        userRole: role,
        userName: profile.displayName || profile.email || "User",
        category,
        subject: subject.trim(),
        description: description.trim(),
        status: "new" as SupportStatus,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      } as SupportTicket;
      setSelectedTicket(created);
      setMode("detail");
    } catch (error: any) {
      Alert.alert("Unable to submit request", error?.message ?? "Please try again.");
    } finally { setSubmitting(false); }
  };

  const submitMessage = async () => {
    if (!profile?.uid || !selectedTicket || !messageText.trim()) return;
    const text = messageText.trim();
    setMessageText("");
    try {
      await sendSupportMessage({
        ticketId: selectedTicket.id,
        senderId: profile.uid,
        senderRole: role,
        senderName: profile.displayName || "User",
        text,
      });
    } catch (error: any) {
      setMessageText(text);
      Alert.alert("Unable to send message", error?.message ?? "Please try again.");
    }
  };

  const openTicket = (ticket: SupportTicket) => {
    setSelectedTicket(ticket);
    setMessages([]);
    setMode("detail");
  };

  if (mode === "home") {
    return (
      <View style={styles.screen}>
        <Header title="Support" subtitle="We're here to help" onBack={onBack} />
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.introCard}>
            <View style={styles.introIcon}><Ionicons name="chatbubbles-outline" size={28} color={colors.accent} /></View>
            <Text style={styles.introTitle}>How can we help?</Text>
            <Text style={[styles.muted, { textAlign: "center", lineHeight: 19 }]}>Submit a request and follow replies from our support team right here.</Text>
          </View>
          <Text style={styles.sectionLabel}>NEW REQUEST</Text>
          <View style={styles.card}>
            <ActionRow icon="help-circle-outline" title="Ask a question" description="Get help or clarification" onPress={() => openNew("question")} />
            <View style={styles.separator} />
            <ActionRow icon="alert-circle-outline" title="Submit a complaint" description="Report an issue with a user or booking" onPress={() => openNew("complaint")} />
            <View style={styles.separator} />
            <ActionRow icon="bug-outline" title="Report a bug" description="Let us know if something isn't working" onPress={() => openNew("bug")} />
          </View>
          <Text style={styles.sectionLabel}>FEEDBACK</Text>
          <View style={styles.card}>
            <ActionRow icon="mail-open-outline" title="My support requests" description="View your requests and support replies" onPress={() => setMode("list")} />
          </View>
          <Text style={styles.smallNote}>Your requests are only visible to you and the support team.</Text>
        </ScrollView>
      </View>
    );
  }

  if (mode === "new") {
    return (
      <View style={styles.screen}>
        <Header title="New request" subtitle={categoryLabels[category]} onBack={goBack} />
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <Text style={styles.fieldLabel}>Request type</Text>
            <View style={styles.categoryWrap}>
              {(["question", "complaint", "bug"] as SupportCategory[]).map((item) => (
                <TouchableOpacity key={item} onPress={() => setCategory(item)} style={[styles.categoryChip, category === item && styles.categoryChipActive]}>
                  <Text style={[styles.categoryText, category === item && styles.categoryTextActive]}>{categoryLabels[item]}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.fieldLabel}>Subject</Text>
            <TextInput value={subject} onChangeText={setSubject} placeholder="Briefly describe your issue" placeholderTextColor={colors.textSecondary} style={styles.textInput} maxLength={100} />
            <Text style={styles.fieldLabel}>Description</Text>
            <TextInput value={description} onChangeText={setDescription} placeholder="Tell us what happened or how we can help..." placeholderTextColor={colors.textSecondary} style={[styles.textInput, styles.multiline]} multiline textAlignVertical="top" maxLength={3000} />
            {category === "complaint" && <>
              <Text style={styles.optionalLabel}>Additional information — optional</Text>
              <Text style={styles.fieldLabel}>Booking ID</Text>
              <TextInput value={bookingId} onChangeText={setBookingId} placeholder="Enter the booking ID, if relevant" placeholderTextColor={colors.textSecondary} style={styles.textInput} autoCapitalize="none" />
              <Text style={styles.fieldLabel}>User ID</Text>
              <TextInput value={relatedUserId} onChangeText={setRelatedUserId} placeholder="Client or master user ID" placeholderTextColor={colors.textSecondary} style={styles.textInput} autoCapitalize="none" />
            </>}
            <TouchableOpacity disabled={submitting} onPress={submitTicket} style={[styles.primaryButton, submitting && { opacity: 0.6 }]}>
              {submitting ? <ActivityIndicator color={colors.accentText} /> : <Text style={styles.primaryButtonText}>Submit request</Text>}
            </TouchableOpacity>
            <Text style={styles.smallNote}>Please do not include passwords, bank card details, or other sensitive information.</Text>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    );
  }

  if (mode === "list") {
    return (
      <View style={styles.screen}>
        <Header title="My support requests" subtitle="Your request history" onBack={goBack} />
        {loading ? <View style={styles.center}><ActivityIndicator color={colors.accent} /></View> : (
          <ScrollView contentContainerStyle={styles.content}>
            {tickets.length === 0 ? <View style={styles.emptyCard}>
              <Ionicons name="file-tray-outline" size={34} color={colors.textSecondary} />
              <Text style={styles.emptyTitle}>No requests yet</Text>
              <Text style={styles.muted}>Your questions and complaints will appear here once submitted.</Text>
            </View> : tickets.map((ticket) => (
              <TouchableOpacity key={ticket.id} activeOpacity={0.75} onPress={() => openTicket(ticket)} style={styles.ticketCard}>
                <View style={styles.ticketTop}>
                  <Text style={styles.ticketNumber}>{ticket.ticketNumber}</Text>
                  <View style={[styles.statusPill, { backgroundColor: `${statusColors[ticket.status]}18` }]}>
                    <Text style={[styles.statusText, { color: statusColors[ticket.status] }]}>{statusLabels[ticket.status]}</Text>
                  </View>
                </View>
                <Text style={styles.ticketSubject}>{ticket.subject}</Text>
                <Text style={styles.muted}>{categoryLabels[ticket.category]} · {formatDate(ticket.createdAt)}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Header title={selectedTicket?.ticketNumber ?? "Request"} subtitle={selectedTicket ? statusLabels[selectedTicket.status] : "Support conversation"} onBack={goBack} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.content}>
          {selectedTicket && <View style={styles.detailCard}>
            <View style={styles.ticketTop}>
              <Text style={styles.ticketNumber}>{categoryLabels[selectedTicket.category]}</Text>
              <View style={[styles.statusPill, { backgroundColor: `${statusColors[selectedTicket.status]}18` }]}><Text style={[styles.statusText, { color: statusColors[selectedTicket.status] }]}>{statusLabels[selectedTicket.status]}</Text></View>
            </View>
            <Text style={styles.ticketSubject}>{selectedTicket.subject}</Text>
            <Text style={styles.muted}>Created: {formatDate(selectedTicket.createdAt)}</Text>
            <Text style={styles.descriptionText}>{selectedTicket.description}</Text>
          </View>}
          {messages.length === 0 ? <Text style={styles.emptyMessages}>No messages yet. Send us additional information and our support team will reply here.</Text> : messages.map((message) => {
            const mine = message.senderId === profile?.uid;
            return <View key={message.id} style={[styles.messageBubble, mine ? styles.myMessage : styles.supportMessage]}>
              <Text style={[styles.messageSender, mine && styles.myMessageText]}>{mine ? "You" : message.senderRole === "support" ? "Support" : message.senderName}</Text>
              <Text style={[styles.messageBody, mine && styles.myMessageText]}>{message.text}</Text>
              <Text style={[styles.messageTime, mine && styles.myMessageText]}>{formatDate(message.createdAt)}</Text>
            </View>;
          })}
        </ScrollView>
        {selectedTicket?.status === "closed" ? <View style={styles.closedNotice}><Text style={styles.muted}>This request is closed. Sending messages is disabled.</Text></View> : (
          <View style={styles.composer}>
            <TextInput value={messageText} onChangeText={setMessageText} placeholder="Write a message..." placeholderTextColor={colors.textSecondary} style={styles.messageInput} multiline maxLength={2000} />
            <TouchableOpacity onPress={submitMessage} disabled={!messageText.trim()} style={[styles.sendButton, !messageText.trim() && { opacity: 0.45 }]}>
              <Ionicons name="send" size={18} color={colors.accentText} />
            </TouchableOpacity>
          </View>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: "row", alignItems: "center", paddingTop: 58, paddingHorizontal: 20, paddingBottom: 18, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 14 },
  backButton: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  headerTitle: { fontSize: 21, fontWeight: "700", color: colors.textPrimary },
  headerSubtitle: { marginTop: 3, fontSize: 12, color: colors.textSecondary },
  content: { padding: 20, paddingBottom: 36, gap: 14 },
  introCard: { alignItems: "center", backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: colors.border, padding: 20, gap: 10 },
  introIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.surfaceMuted, alignItems: "center", justifyContent: "center" },
  introTitle: { color: colors.textPrimary, fontSize: 18, fontWeight: "700" },
  sectionLabel: { color: colors.textSecondary, fontSize: 11, fontWeight: "700", letterSpacing: 1.1, marginTop: 8 },
  card: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14 },
  actionRow: { minHeight: 72, flexDirection: "row", alignItems: "center", gap: 12 },
  actionIcon: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceMuted },
  actionTitle: { color: colors.textPrimary, fontSize: 14, fontWeight: "600" },
  muted: { color: colors.textSecondary, fontSize: 12, lineHeight: 18 },
  separator: { height: 1, backgroundColor: colors.border, marginLeft: 52 },
  smallNote: { color: colors.textSecondary, fontSize: 11, lineHeight: 17, textAlign: "center", marginTop: 4 },
  fieldLabel: { color: colors.textPrimary, fontSize: 13, fontWeight: "600", marginBottom: -7 },
  optionalLabel: { color: colors.textSecondary, fontSize: 12, fontWeight: "700", marginTop: 8 },
  categoryWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  categoryChip: { borderWidth: 1, borderColor: colors.border, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 9, backgroundColor: colors.surface },
  categoryChipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  categoryText: { fontSize: 12, color: colors.textPrimary },
  categoryTextActive: { color: colors.accentText, fontWeight: "600" },
  textInput: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: colors.surface, paddingHorizontal: 14, paddingVertical: 12, color: colors.textPrimary, fontSize: 14 },
  multiline: { minHeight: 130, paddingTop: 13 },
  primaryButton: { minHeight: 50, borderRadius: 14, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center", marginTop: 6 },
  primaryButtonText: { color: colors.accentText, fontSize: 14, fontWeight: "700" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyCard: { alignItems: "center", backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 28, gap: 10, marginTop: 20 },
  emptyTitle: { color: colors.textPrimary, fontSize: 16, fontWeight: "700" },
  ticketCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 15, padding: 15, gap: 8 },
  ticketTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  ticketNumber: { color: colors.textSecondary, fontSize: 11, fontWeight: "700", letterSpacing: 0.4 },
  statusPill: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: 20 },
  statusText: { fontSize: 10, fontWeight: "700" },
  ticketSubject: { color: colors.textPrimary, fontSize: 15, fontWeight: "700" },
  detailCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 16, gap: 10 },
  descriptionText: { color: colors.textPrimary, fontSize: 13, lineHeight: 20, marginTop: 4 },
  emptyMessages: { color: colors.textSecondary, fontSize: 12, lineHeight: 18, textAlign: "center", padding: 18 },
  messageBubble: { maxWidth: "88%", borderRadius: 16, padding: 12, gap: 5 },
  myMessage: { alignSelf: "flex-end", backgroundColor: colors.accent },
  supportMessage: { alignSelf: "flex-start", backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  messageSender: { color: colors.textSecondary, fontSize: 10, fontWeight: "700" },
  messageBody: { color: colors.textPrimary, fontSize: 13, lineHeight: 19 },
  messageTime: { color: colors.textSecondary, fontSize: 9, alignSelf: "flex-end" },
  myMessageText: { color: colors.accentText },
  composer: { flexDirection: "row", alignItems: "flex-end", gap: 9, padding: 12, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface },
  messageInput: { flex: 1, maxHeight: 100, minHeight: 42, borderWidth: 1, borderColor: colors.border, borderRadius: 20, paddingHorizontal: 15, paddingVertical: 10, color: colors.textPrimary, fontSize: 14, backgroundColor: colors.background },
  sendButton: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center" },
  closedNotice: { padding: 15, alignItems: "center", borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface },
});
