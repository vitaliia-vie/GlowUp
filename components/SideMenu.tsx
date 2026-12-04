import Avatar from "@/components/Avatar";
import { colors } from "@/constants/theme";
import { useAuth } from "@/contexts/AuthContext";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

type MenuRole = "client" | "master";
type MenuItem = {
  label: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  href: string;
};

const CLIENT_ITEMS: MenuItem[] = [
  { label: "My Profile", icon: "person-outline", href: "/(client)/profile" },
  { label: "My Bookings", icon: "calendar-outline", href: "/(client)/bookings" },
  { label: "Messages", icon: "chatbubble-ellipses-outline", href: "/(client)/messages" },
  { label: "Notifications", icon: "notifications-outline", href: "/(client)/notifications" },
  { label: "Notification Settings", icon: "options-outline", href: "/(client)/notification-settings" },
  { label: "Privacy & Security", icon: "lock-closed-outline", href: "/(client)/privacy-security" },
  { label: "Invite Friends", icon: "gift-outline", href: "/(client)/invite-friends" },
  { label: "Settings", icon: "settings-outline", href: "/(client)/settings" },
  { label: "Help & Support", icon: "help-circle-outline", href: "/(client)/help-support" },
  { label: "Terms & Privacy", icon: "shield-checkmark-outline", href: "/(client)/terms-privacy" },
];

const MASTER_ITEMS: MenuItem[] = [
  { label: "My Profile", icon: "person-outline", href: "/(master)/profile" },
  { label: "My Bookings", icon: "calendar-outline", href: "/(master)/bookings" },
  { label: "My Services", icon: "cut-outline", href: "/(master)/services" },
  { label: "Portfolio", icon: "images-outline", href: "/(master)/portfolio" },
  { label: "Availability", icon: "time-outline", href: "/(master)/availability" },
  { label: "Messages", icon: "chatbubble-ellipses-outline", href: "/(master)/messages" },
  { label: "Notifications", icon: "notifications-outline", href: "/(master)/notifications" },
  { label: "Notification Settings", icon: "options-outline", href: "/(master)/notification-settings" },
  { label: "Privacy & Security", icon: "lock-closed-outline", href: "/(master)/privacy-security" },
  { label: "Invite Friends", icon: "gift-outline", href: "/(master)/invite-friends" },
  { label: "Settings", icon: "settings-outline", href: "/(master)/settings" },
  { label: "Help & Support", icon: "help-circle-outline", href: "/(master)/help-support" },
  { label: "Terms & Privacy", icon: "shield-checkmark-outline", href: "/(master)/terms-privacy" },
];

type Props = { role: MenuRole };

export default function SideMenu({ role }: Props) {
  const [visible, setVisible] = useState(false);
  const { profile, signOut } = useAuth();
  const router = useRouter();
  const items = role === "master" ? MASTER_ITEMS : CLIENT_ITEMS;

  const openRoute = (href: string) => {
    setVisible(false);
    router.push(href as never);
  };

  const handleSignOut = async () => {
    setVisible(false);
    await signOut();
  };

  return (
    <>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Open navigation menu"
        activeOpacity={0.8}
        onPress={() => setVisible(true)}
        style={styles.menuButton}
      >
        <Ionicons name="menu" size={25} color="#FFFFFF" />
      </TouchableOpacity>

      <Modal
        visible={visible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setVisible(false)}
      >
        <View style={styles.modalRoot}>
          <Pressable style={styles.scrim} onPress={() => setVisible(false)} />
          <View style={styles.drawer}>
            <View style={styles.drawerHeader}>
              <View style={styles.userRow}>
                <Avatar
                  displayName={profile?.displayName ?? ""}
                  avatarUrl={profile?.avatarUrl}
                  size={52}
                />
                <View style={styles.userInfo}>
                  <Text style={styles.userName} numberOfLines={1}>
                    {profile?.displayName || "GlowUp user"}
                  </Text>
                  <Text style={styles.userRole}>
                    {role === "master" ? "Beauty master" : "Client"}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                accessibilityLabel="Close navigation menu"
                onPress={() => setVisible(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={22} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <View style={styles.divider} />
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.items}
            >
              {items.map((item) => (
                <TouchableOpacity
                  key={item.href}
                  activeOpacity={0.7}
                  style={styles.item}
                  onPress={() => openRoute(item.href)}
                >
                  <Ionicons
                    name={item.icon}
                    size={21}
                    color={colors.textSecondary}
                    style={styles.itemIcon}
                  />
                  <Text style={styles.itemLabel}>{item.label}</Text>
                  <Ionicons
                    name="chevron-forward"
                    size={17}
                    color={colors.textSecondary}
                  />
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.divider} />
            <TouchableOpacity
              activeOpacity={0.7}
              style={styles.logout}
              onPress={handleSignOut}
            >
              <Ionicons name="log-out-outline" size={21} color={colors.danger} />
              <Text style={styles.logoutText}>Log out</Text>
            </TouchableOpacity>
            <Text style={styles.brand}>GlowUp</Text>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  modalRoot: { flex: 1, flexDirection: "row" },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(20, 18, 16, 0.48)",
  },
  drawer: {
    width: "82%",
    maxWidth: 360,
    height: "100%",
    backgroundColor: colors.background,
    paddingTop: 58,
    paddingHorizontal: 20,
    paddingBottom: 28,
    borderTopRightRadius: 22,
    borderBottomRightRadius: 22,
  },
  drawerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingBottom: 20,
  },
  userRow: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  userInfo: { flex: 1 },
  userName: { color: colors.textPrimary, fontSize: 17, fontWeight: "700" },
  userRole: { color: colors.textSecondary, fontSize: 13, marginTop: 3 },
  closeButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  divider: { height: 1, backgroundColor: colors.border },
  items: { paddingVertical: 12, gap: 4 },
  item: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  itemIcon: { width: 30 },
  itemLabel: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: "600",
  },
  logout: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 10,
    paddingVertical: 16,
  },
  logoutText: { color: colors.danger, fontSize: 15, fontWeight: "700" },
  brand: {
    color: colors.textSecondary,
    fontSize: 12,
    textAlign: "center",
    marginTop: 8,
    letterSpacing: 1.5,
  },
  menuButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
});
