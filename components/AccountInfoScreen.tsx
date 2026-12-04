import SupportCenter from "@/components/SupportCenter";
import { colors } from "@/constants/theme";
import { useAuth } from "@/contexts/AuthContext";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

type PageKind = "settings" | "help" | "terms";

type Props = {
  kind: PageKind;
  role: "client" | "master";
};

type IconName = React.ComponentProps<typeof Ionicons>["name"];

function PageHeader({ title, subtitle }: { title: string; subtitle: string }) {
  const router = useRouter();
  return (
    <View style={styles.header}>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Go back"
        onPress={() => router.back()}
        style={styles.backButton}
      >
        <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
      </TouchableOpacity>
      <View style={styles.headerText}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
    </View>
  );
}

function RowLink({
  icon,
  title,
  description,
  onPress,
}: {
  icon: IconName;
  title: string;
  description: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity activeOpacity={0.75} onPress={onPress} style={styles.linkRow}>
      <View style={styles.iconWrap}>
        <Ionicons name={icon} size={21} color={colors.accent} />
      </View>
      <View style={styles.linkCopy}>
        <Text style={styles.linkTitle}>{title}</Text>
        <Text style={styles.linkDescription}>{description}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
    </TouchableOpacity>
  );
}

function InfoCard({ title, children }: { title: string; children: string }) {
  return (
    <View style={styles.infoCard}>
      <Text style={styles.infoTitle}>{title}</Text>
      <Text style={styles.body}>{children}</Text>
    </View>
  );
}

export default function AccountInfoScreen({ kind, role }: Props) {
  const router = useRouter();
  const { profile } = useAuth();

  const profilePath = role === "master" ? "/(master)/profile" : "/(client)/profile";
  const bookingsPath = role === "master" ? "/(master)/bookings" : "/(client)/bookings";
  const messagesPath = role === "master" ? "/(master)/messages" : "/(client)/messages";
  const notificationsPath =
    role === "master" ? "/(master)/notifications" : "/(client)/notifications";

  if (kind === "settings") {
    return (
      <View style={styles.screen}>
        <PageHeader title="Settings" subtitle="Manage your GlowUp account" />
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Text style={styles.sectionLabel}>ACCOUNT</Text>
          <View style={styles.group}>
            <RowLink
              icon="person-outline"
              title="Profile information"
              description="Update your name, photo and contact details"
              onPress={() => router.push(profilePath as never)}
            />
          </View>
          <Text style={styles.sectionLabel}>APP</Text>
          <View style={styles.group}>
            <RowLink
              icon="notifications-outline"
              title="Notifications"
              description="View your notifications"
              onPress={() => router.push(notificationsPath as never)}
            />
            <View style={styles.separator} />
            <RowLink
              icon="chatbubble-ellipses-outline"
              title="Messages"
              description="Open your conversations"
              onPress={() => router.push(messagesPath as never)}
            />
            <View style={styles.separator} />
            <RowLink
              icon="calendar-outline"
              title="Bookings"
              description="View and manage your appointments"
              onPress={() => router.push(bookingsPath as never)}
            />
          </View>
          <View style={styles.note}>
            <Ionicons name="information-circle-outline" size={19} color={colors.textSecondary} />
            <Text style={styles.noteText}>
              More app preferences can be added here as GlowUp settings become available.
            </Text>
          </View>
          <Text style={styles.version}>Signed in as {profile?.email ?? "GlowUp user"}</Text>
        </ScrollView>
      </View>
    );
  }

  if (kind === "help") {
    return <SupportCenter role={role} onBack={() => router.back()} />;
  }

  return (
    <View style={styles.screen}>
      <PageHeader title="Terms & Privacy" subtitle="Important information about using GlowUp" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.note}>
          <Ionicons name="alert-circle-outline" size={19} color={colors.textSecondary} />
          <Text style={styles.noteText}>
            This is an in-app draft structure. The final legal text must be reviewed and completed
            with the app owner's legal and contact details before public release.
          </Text>
        </View>
        <InfoCard title="Terms of Use">
          By using GlowUp, you agree to use the app lawfully and provide accurate account
          information. You are responsible for keeping your account credentials secure and for
          the content you submit. Booking details and service information should be checked in the
          app before relying on them. The final terms should explain account eligibility,
          cancellations, payments, prohibited conduct, liability, dispute handling and the
          governing law applicable to the app.
        </InfoCard>
        <InfoCard title="Privacy">
          GlowUp uses account and profile information to provide app features such as profiles,
          bookings and communication. The final privacy policy must identify the data controller,
          the exact categories of personal data collected, purposes and legal bases for processing,
          Firebase and other service providers, retention periods, user rights, security practices
          and how users can contact the data controller.
        </InfoCard>
        <InfoCard title="Your choices">
          Keep your profile information accurate and only share information you are comfortable
          providing through the app. The final policy should explain how users can access,
          correct or request deletion of their personal information.
        </InfoCard>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 58,
    paddingHorizontal: 20,
    paddingBottom: 18,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 14,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
  },
  headerText: { flex: 1 },
  title: { fontSize: 22, fontWeight: "700", color: colors.textPrimary },
  subtitle: { marginTop: 3, fontSize: 13, color: colors.textSecondary },
  content: { padding: 20, paddingBottom: 40, gap: 14 },
  sectionLabel: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginTop: 8,
    marginBottom: -4,
  },
  group: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
  },
  linkRow: { minHeight: 70, flexDirection: "row", alignItems: "center", gap: 12 },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  linkCopy: { flex: 1 },
  linkTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: "600" },
  linkDescription: { color: colors.textSecondary, fontSize: 12, marginTop: 3 },
  separator: { height: 1, backgroundColor: colors.border, marginLeft: 52 },
  note: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 14,
    borderRadius: 14,
    backgroundColor: colors.surfaceMuted,
  },
  noteText: { flex: 1, color: colors.textSecondary, fontSize: 12, lineHeight: 18 },
  version: { color: colors.textSecondary, fontSize: 11, textAlign: "center", marginTop: 8 },
  infoCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 8,
  },
  infoTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: "700" },
  body: { color: colors.textSecondary, fontSize: 13, lineHeight: 20 },
  introCard: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    gap: 9,
  },
  largeIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  introTitle: { color: colors.textPrimary, fontSize: 18, fontWeight: "700" },
});
