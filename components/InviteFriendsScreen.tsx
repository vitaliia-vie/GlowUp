import PageHeader from "@/components/PageHeader";
import { buildInviteMessage, INVITE_URL } from "@/constants/invite";
import { colors } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { Alert, ScrollView, Share, StyleSheet, Text, TouchableOpacity, View } from "react-native";

type Props = { role: "client" | "master" };

const INTRO: Record<Props["role"], string> = {
  client:
    "Know someone who books beauty services? Send them GlowUp and find trusted masters together.",
  master:
    "Know a fellow master or a client who'd love GlowUp? Send them your invite and grow the community.",
};

export default function InviteFriendsScreen({ role }: Props) {
  const message = buildInviteMessage();

  const handleShare = async () => {
    try {
      await Share.share({ message });
    } catch (error: any) {
      Alert.alert("Error", error.message ?? "Could not open the share menu.");
    }
  };

  return (
    <View style={styles.screen}>
      <PageHeader
        title="Invite friends"
        subtitle="Share GlowUp with people you know"
      />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <View style={styles.heroIcon}>
            <Ionicons name="gift-outline" size={28} color={colors.accent} />
          </View>
          <Text style={styles.heroTitle}>Bring your friends to GlowUp</Text>
          <Text style={styles.heroText}>{INTRO[role]}</Text>
        </View>

        <Text style={styles.sectionLabel}>YOUR INVITE</Text>
        <View style={styles.preview}>
          <Text style={styles.previewText}>{message}</Text>
        </View>

        <TouchableOpacity
          style={styles.shareButton}
          activeOpacity={0.85}
          onPress={handleShare}
        >
          <Ionicons name="share-social-outline" size={19} color={colors.accentText} />
          <Text style={styles.shareButtonText}>Share invite link</Text>
        </TouchableOpacity>

        <Text style={styles.linkHint} numberOfLines={1}>
          {INVITE_URL}
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingBottom: 40, gap: 14 },
  hero: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 22,
    gap: 10,
  },
  heroIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  heroTitle: { color: colors.textPrimary, fontSize: 18, fontWeight: "700" },
  heroText: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    textAlign: "center",
  },
  sectionLabel: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginTop: 8,
    marginBottom: -4,
  },
  preview: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  previewText: { color: colors.textPrimary, fontSize: 14, lineHeight: 21 },
  shareButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    backgroundColor: colors.accent,
    borderRadius: 14,
    minHeight: 52,
    marginTop: 6,
  },
  shareButtonText: { color: colors.accentText, fontSize: 15, fontWeight: "700" },
  linkHint: {
    color: colors.textSecondary,
    fontSize: 11,
    textAlign: "center",
  },
});
