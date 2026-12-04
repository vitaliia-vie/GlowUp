import PageHeader from "@/components/PageHeader";
import { colors } from "@/constants/theme";
import { useAuth } from "@/contexts/AuthContext";
import {
  changePassword,
  deleteAccount,
  friendlyAuthError,
} from "@/services/accountApi";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { ComponentProps, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

type Props = { role: "client" | "master" };
type IconName = ComponentProps<typeof Ionicons>["name"];

function ActionRow({
  icon,
  title,
  description,
  onPress,
  trailing = "chevron-forward",
  danger = false,
  busy = false,
}: {
  icon: IconName;
  title: string;
  description: string;
  onPress: () => void;
  trailing?: IconName;
  danger?: boolean;
  busy?: boolean;
}) {
  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={onPress}
      disabled={busy}
      style={styles.actionRow}
    >
      <View style={[styles.iconWrap, danger && styles.iconWrapDanger]}>
        <Ionicons
          name={icon}
          size={21}
          color={danger ? colors.danger : colors.accent}
        />
      </View>
      <View style={styles.copy}>
        <Text style={[styles.rowTitle, danger && { color: colors.danger }]}>
          {title}
        </Text>
        <Text style={styles.rowDescription}>{description}</Text>
      </View>
      {busy ? (
        <ActivityIndicator size="small" color={colors.textSecondary} />
      ) : (
        <Ionicons name={trailing} size={18} color={colors.textSecondary} />
      )}
    </TouchableOpacity>
  );
}

export default function PrivacySecurityScreen({ role }: Props) {
  const router = useRouter();
  const { profile, signOutEverywhere } = useAuth();
  const profilePath =
    role === "master" ? "/(master)/profile" : "/(client)/profile";

  // Change password
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  // Sign out of all devices
  const [isSigningOutEverywhere, setIsSigningOutEverywhere] = useState(false);

  // Delete account
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const closePasswordForm = () => {
    setPasswordOpen(false);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert("Missing fields", "Please fill in all three fields.");
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert(
        "Invalid password",
        "The new password must have at least 6 characters.",
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert("Invalid password", "The new passwords don't match.");
      return;
    }
    if (newPassword === currentPassword) {
      Alert.alert(
        "Invalid password",
        "Choose a password that is different from the current one.",
      );
      return;
    }

    setIsSavingPassword(true);
    try {
      await changePassword(currentPassword, newPassword);
      closePasswordForm();
      Alert.alert("Saved", "Your password has been changed.");
    } catch (error) {
      Alert.alert("Error", friendlyAuthError(error));
    } finally {
      setIsSavingPassword(false);
    }
  };

  const handleSignOutEverywhere = () => {
    Alert.alert(
      "Sign out of all devices",
      "You stay signed in here. Every other phone is signed out the next time it opens GlowUp.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Sign out all",
          style: "destructive",
          onPress: async () => {
            setIsSigningOutEverywhere(true);
            try {
              await signOutEverywhere();
              Alert.alert(
                "Done",
                "Your other devices will be signed out the next time they open GlowUp.",
              );
            } catch (error: any) {
              Alert.alert(
                "Error",
                error.message ?? "Could not sign out your other devices.",
              );
            } finally {
              setIsSigningOutEverywhere(false);
            }
          },
        },
      ],
    );
  };

  const closeDeleteModal = () => {
    if (isDeleting) return;
    setDeleteOpen(false);
    setDeletePassword("");
    setDeleteError(null);
  };

  const handleDeleteAccount = async () => {
    if (!deletePassword) return;
    setDeleteError(null);
    setIsDeleting(true);
    try {
      // On success the app signs out by itself and returns to the login screen
      await deleteAccount(deletePassword, profile?.displayName ?? "A user");
    } catch (error) {
      setDeleteError(friendlyAuthError(error));
      setIsDeleting(false);
    }
  };

  return (
    <View style={styles.screen}>
      <PageHeader
        title="Privacy & security"
        subtitle="Protect your account and your data"
      />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.sectionLabel}>SIGN-IN</Text>
        <View style={styles.group}>
          <ActionRow
            icon="key-outline"
            title="Change password"
            description="Use a strong password you don't use elsewhere"
            trailing={passwordOpen ? "chevron-up" : "chevron-down"}
            onPress={() =>
              passwordOpen ? closePasswordForm() : setPasswordOpen(true)
            }
          />
          {passwordOpen && (
            <View style={styles.form}>
              <TextInput
                style={styles.input}
                value={currentPassword}
                onChangeText={setCurrentPassword}
                placeholder="Current password"
                placeholderTextColor={colors.textSecondary}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TextInput
                style={styles.input}
                value={newPassword}
                onChangeText={setNewPassword}
                placeholder="New password (at least 6 characters)"
                placeholderTextColor={colors.textSecondary}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TextInput
                style={styles.input}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Repeat the new password"
                placeholderTextColor={colors.textSecondary}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TouchableOpacity
                style={[styles.primaryButton, isSavingPassword && { opacity: 0.6 }]}
                onPress={handleChangePassword}
                disabled={isSavingPassword}
              >
                {isSavingPassword ? (
                  <ActivityIndicator color={colors.accentText} />
                ) : (
                  <Text style={styles.primaryButtonText}>Save password</Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </View>

        <Text style={styles.sectionLabel}>YOUR DATA</Text>
        <View style={styles.group}>
          <ActionRow
            icon="person-outline"
            title="Profile information"
            description="Edit your name, photo and contact details"
            onPress={() => router.push(profilePath as never)}
          />
          <View style={styles.separator} />
          <View style={styles.actionRow}>
            <View style={styles.iconWrap}>
              <Ionicons name="mail-outline" size={21} color={colors.accent} />
            </View>
            <View style={styles.copy}>
              <Text style={styles.rowTitle}>Account email</Text>
              <Text style={styles.rowDescription} numberOfLines={1}>
                {profile?.email ?? ""}
              </Text>
            </View>
          </View>
        </View>

        <Text style={styles.sectionLabel}>DEVICES</Text>
        <View style={styles.group}>
          <ActionRow
            icon="phone-portrait-outline"
            title="Sign out of all devices"
            description="Close GlowUp on every other phone"
            onPress={handleSignOutEverywhere}
            busy={isSigningOutEverywhere}
          />
        </View>

        <Text style={styles.sectionLabel}>ACCOUNT</Text>
        <View style={styles.group}>
          <ActionRow
            icon="trash-outline"
            title="Delete account"
            description="Permanently remove your account and data"
            onPress={() => setDeleteOpen(true)}
            danger
          />
        </View>
      </ScrollView>

      <Modal
        visible={deleteOpen}
        transparent
        animationType="fade"
        onRequestClose={closeDeleteModal}
      >
        <KeyboardAvoidingView
          style={styles.backdrop}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalIcon}>
              <Ionicons
                name="alert-circle-outline"
                size={28}
                color={colors.danger}
              />
            </View>
            <Text style={styles.modalTitle}>Delete your account?</Text>
            <Text style={styles.modalText}>
              This removes your profile, services, portfolio and availability,
              and cancels your upcoming appointments. It can't be undone.
            </Text>
            <Text style={styles.modalText}>
              Conversations and reviews you shared with other people may stay
              visible to them.
            </Text>

            <TextInput
              style={styles.input}
              value={deletePassword}
              onChangeText={(text) => {
                setDeletePassword(text);
                setDeleteError(null);
              }}
              placeholder="Enter your password to confirm"
              placeholderTextColor={colors.textSecondary}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              editable={!isDeleting}
            />
            {deleteError ? (
              <Text style={styles.errorText}>{deleteError}</Text>
            ) : null}

            <TouchableOpacity
              style={[
                styles.dangerButton,
                (!deletePassword || isDeleting) && styles.dangerButtonDisabled,
              ]}
              onPress={handleDeleteAccount}
              disabled={!deletePassword || isDeleting}
            >
              {isDeleting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.dangerButtonText}>Delete my account</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity onPress={closeDeleteModal} disabled={isDeleting}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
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
  actionRow: {
    minHeight: 70,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  iconWrapDanger: { backgroundColor: "#F6E6E3" },
  copy: { flex: 1 },
  rowTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: "600" },
  rowDescription: { color: colors.textSecondary, fontSize: 12, marginTop: 3 },
  separator: { height: 1, backgroundColor: colors.border, marginLeft: 52 },
  form: {
    gap: 10,
    paddingTop: 4,
    paddingBottom: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingVertical: 14,
  },
  input: {
    backgroundColor: colors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: colors.textPrimary,
    fontSize: 14,
  },
  primaryButton: {
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonText: {
    color: colors.accentText,
    fontSize: 14,
    fontWeight: "700",
  },

  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    padding: 24,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 20,
    gap: 10,
  },
  modalIcon: {
    alignSelf: "center",
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#F6E6E3",
    alignItems: "center",
    justifyContent: "center",
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: colors.textPrimary,
    textAlign: "center",
  },
  modalText: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
    textAlign: "center",
  },
  errorText: { color: colors.danger, fontSize: 13, lineHeight: 18 },
  dangerButton: {
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: colors.danger,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  dangerButtonDisabled: { opacity: 0.45 },
  dangerButtonText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
  cancelText: {
    color: colors.textSecondary,
    fontWeight: "600",
    textAlign: "center",
    marginTop: 6,
  },
});
