import PageHeader from "@/components/PageHeader";
import { colors } from "@/constants/theme";
import { useAuth } from "@/contexts/AuthContext";
import { resolveNotificationSettings } from "@/services/notificationPreferences";
import { saveNotificationSettings } from "@/services/profileApi";
import { NotificationSettings } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import * as Notifications from "expo-notifications";
import { ComponentProps, useEffect, useState } from "react";
import {
  Alert,
  AppState,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

type Role = "client" | "master";
type IconName = ComponentProps<typeof Ionicons>["name"];

type Row = {
  key: keyof NotificationSettings;
  icon: IconName;
  title: string;
  description: Record<Role, string>;
  roles: Role[];
};

const ROWS: Row[] = [
  {
    key: "bookings",
    icon: "calendar-outline",
    title: "Bookings",
    description: {
      client: "Confirmations and updates about your appointments",
      master: "New requests and changes to your appointments",
    },
    roles: ["client", "master"],
  },
  {
    key: "messages",
    icon: "chatbubble-ellipses-outline",
    title: "Messages",
    description: {
      client: "New messages from masters",
      master: "New messages from clients",
    },
    roles: ["client", "master"],
  },
  {
    key: "reminders",
    icon: "alarm-outline",
    title: "Appointment reminders",
    description: {
      client: "A reminder 24 hours and 2 hours before a confirmed visit",
      master: "A reminder 24 hours and 2 hours before your own visits as a client",
    },
    roles: ["client", "master"],
  },
  {
    key: "cancellations",
    icon: "close-circle-outline",
    title: "Cancellations",
    description: {
      client: "When an appointment is cancelled",
      master: "When a client cancels an appointment",
    },
    roles: ["client", "master"],
  },
  {
    key: "reviews",
    icon: "star-outline",
    title: "Reviews",
    description: {
      client: "",
      master: "When a client leaves a review",
    },
    roles: ["master"],
  },
];

type Props = { role: Role };

export default function NotificationSettingsScreen({ role }: Props) {
  const { profile, setProfile } = useAuth();
  const settings = resolveNotificationSettings(profile?.notificationSettings);
  const rows = ROWS.filter((row) => row.roles.includes(role));

  // null = not checked yet. false = switched off in the phone's own settings.
  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(
    null,
  );

  useEffect(() => {
    if (Platform.OS === "web") return;

    const check = () => {
      Notifications.getPermissionsAsync()
        .then((permission) => setPermissionGranted(permission.granted))
        .catch(() => {});
    };

    check();
    // The person may come back from the phone's settings
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") check();
    });
    return () => subscription.remove();
  }, []);

  const handleToggle = async (key: keyof NotificationSettings, value: boolean) => {
    if (!profile) return;

    const previous = profile;
    const next: NotificationSettings = { ...settings, [key]: value };

    // Flip the switch instantly, roll back if saving fails
    setProfile({ ...profile, notificationSettings: next });
    try {
      await saveNotificationSettings(profile.uid, next);
    } catch (error: any) {
      setProfile(previous);
      Alert.alert("Error", error.message ?? "Could not save your settings.");
    }
  };

  return (
    <View style={styles.screen}>
      <PageHeader
        title="Notification settings"
        subtitle="Choose what GlowUp tells you about"
      />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {permissionGranted === false && (
          <View style={styles.warning}>
            <Ionicons
              name="notifications-off-outline"
              size={20}
              color={colors.danger}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.warningTitle}>
                Notifications are off on this phone
              </Text>
              <Text style={styles.warningText}>
                Turn them on in your phone settings to receive push alerts.
              </Text>
              <TouchableOpacity
                style={styles.warningButton}
                onPress={() => Linking.openSettings().catch(() => {})}
              >
                <Text style={styles.warningButtonText}>Open phone settings</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <View style={styles.group}>
          {rows.map((row, index) => (
            <View key={row.key}>
              {index > 0 && <View style={styles.separator} />}
              <View style={styles.row}>
                <View style={styles.iconWrap}>
                  <Ionicons name={row.icon} size={21} color={colors.accent} />
                </View>
                <View style={styles.copy}>
                  <Text style={styles.rowTitle}>{row.title}</Text>
                  <Text style={styles.rowDescription}>
                    {row.description[role]}
                  </Text>
                </View>
                <Switch
                  value={settings[row.key]}
                  onValueChange={(value) => handleToggle(row.key, value)}
                  trackColor={{ false: colors.border, true: colors.accent }}
                  thumbColor="#FFFFFF"
                />
              </View>
            </View>
          ))}
        </View>

        <View style={styles.note}>
          <Ionicons
            name="information-circle-outline"
            size={19}
            color={colors.textSecondary}
          />
          <Text style={styles.noteText}>
            When a type is off, you get no alert and no entry in your
            Notifications list for it. Reminders are set on each phone and
            update the next time the app opens.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingBottom: 40, gap: 14 },
  group: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
  },
  row: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 8,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  copy: { flex: 1 },
  rowTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: "600" },
  rowDescription: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 3,
    lineHeight: 17,
  },
  separator: { height: 1, backgroundColor: colors.border, marginLeft: 52 },
  warning: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 14,
    borderRadius: 14,
    backgroundColor: "#F6E6E3",
  },
  warningTitle: { color: colors.textPrimary, fontSize: 14, fontWeight: "700" },
  warningText: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 3,
  },
  warningButton: {
    alignSelf: "flex-start",
    marginTop: 10,
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  warningButtonText: {
    color: colors.accentText,
    fontSize: 13,
    fontWeight: "600",
  },
  note: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 14,
    borderRadius: 14,
    backgroundColor: colors.surfaceMuted,
  },
  noteText: {
    flex: 1,
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
});
