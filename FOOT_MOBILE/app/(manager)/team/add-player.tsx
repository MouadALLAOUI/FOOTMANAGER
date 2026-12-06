import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { CairoText as Text } from '@/components/ui/CairoText';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  Check,
  ChevronDown,
  Search,
  UserPlus,
  X,
} from '@/components/icons';
import Svg, { Rect, Line, Circle } from 'react-native-svg';

import { useCreatePlayer } from '@/api/managerTeam';
import { get, post } from '@/api/client';
import { Avatar } from '@/components/ui/Avatar';
import { tr } from '@/i18n/tr';

// ── Football Pitch Tactics Icon ──
function PitchIcon({ size = 20, color = '#101418' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size * 0.75} viewBox="0 0 24 18" fill="none">
      <Rect x="1" y="1" width="22" height="16" rx="2" stroke={color} strokeWidth="1.6" />
      <Line x1="12" y1="1" x2="12" y2="17" stroke={color} strokeWidth="1.4" />
      <Circle cx="12" cy="9" r="3.5" stroke={color} strokeWidth="1.4" />
    </Svg>
  );
}

// ── Supported Position Definitions ──
const POSITION_OPTIONS = [
  { key: 'forward', label: 'مهاجم (Forward)' },
  { key: 'midfielder', label: 'وسط (Midfielder)' },
  { key: 'defender', label: 'مدافع (Defender)' },
  { key: 'goalkeeper', label: 'حارس مرمى (Goalkeeper)' },
];

interface PlayerSuggestion {
  id: number;
  user_id?: number;
  name: string;
  position?: string;
  avatar_url?: string | null;
}

export default function AddPlayerScreen(): React.JSX.Element {
  const router = useRouter();
  const createPlayerMutation = useCreatePlayer();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerSuggestion | null>(null);
  const [selectedPosition, setSelectedPosition] = useState<string>('');
  const [showPositionPicker, setShowPositionPicker] = useState(false);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [suggestions, setSuggestions] = useState<PlayerSuggestion[]>([]);

  // ── Autocomplete Search API ──
  const searchRegisteredPlayers = useCallback(async (query: string) => {
    if (!query.trim()) {
      setSuggestions([]);
      return;
    }

    setLoadingSearch(true);
    try {
      // Query existing recruitment search endpoint
      const res = await get<{
        players?: {
          id: number;
          user_id?: number;
          position?: string;
          user?: {
            id: number;
            name: string;
            avatar_url?: string | null;
          };
        }[];
      }>('/manager/recruitment/search', {
        params: { search: query.trim() },
      });

      setSuggestions(
        (res?.players ?? []).slice(0, 5).map((p) => ({
          id: p.id,
          user_id: p.user?.id || p.user_id,
          name: p.user?.name || tr('لاعب {0}', [p.id]),
          position: p.position,
          avatar_url: p.user?.avatar_url,
        })),
      );
    } catch {
      // Search is optional: the typed name can still be added.
      setSuggestions([]);
    } finally {
      setLoadingSearch(false);
    }
  }, []);

  // Debounced search trigger
  useEffect(() => {
    const handler = setTimeout(() => {
      void searchRegisteredPlayers(searchQuery);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery, searchRegisteredPlayers]);

  const handleSelectPlayer = (player: PlayerSuggestion) => {
    setSelectedPlayer(player);
    setSearchQuery(player.name);
    if (player.position) {
      setSelectedPosition(player.position);
    }
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    setSelectedPlayer(null);
    setSuggestions([]);
  };

  // ── Main Action: Add Player ──
  const handleAddPlayer = async () => {
    const finalName = selectedPlayer?.name || searchQuery.trim();

    if (!finalName) {
      Alert.alert(tr('تنبيه'), tr('يرجى إدخال اسم اللاعب أو اختياره من القائمة.'));
      return;
    }

    if (!selectedPosition) {
      Alert.alert(tr('تنبيه'), tr('يرجى اختيار مركز اللاعب.'));
      return;
    }

    setSubmitting(true);
    try {
      // 1. If player has user_id, use team membership add
      if (selectedPlayer?.user_id) {
        await post('/manager/team-members', {
          user_id: selectedPlayer.user_id,
          position: selectedPosition,
        });
      } else {
        // 2. Add squad player via managerTeam mutation
        await createPlayerMutation.mutateAsync({
          name: finalName,
          position: selectedPosition,
        });
      }

      Alert.alert(
        tr('تمت الإضافة بنجاح'),
        tr('تمت إضافة اللاعب {0} إلى فريقك بنجاح.', [finalName]),
        [
          {
            text: tr('حسناً'),
            onPress: () => router.back(),
          },
        ]
      );
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || tr('تعذر إضافة اللاعب حالياً، يرجى المحاولة لاحقاً.');
      Alert.alert(tr('خطأ في الإضافة'), msg);
    } finally {
      setSubmitting(false);
    }
  };


  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: 6, paddingBottom: 40 },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ─── B. Page Title Block ─── */}
        <View style={styles.titleBlock}>
          {/* Title & Subtitle (Center / Right) */}
          <View style={styles.titleTextsCol}>
            <View style={styles.titleRow}>
              <UserPlus size={24} color="#101418" />
              <Text style={styles.titleText}>{tr(tr('إضافة لاعب جديد'))}</Text>
            </View>
            <Text style={styles.subtitleText}>{tr(tr('أضف لاعباً إلى فريقك'))}</Text>
          </View>
        </View>

        {/* ─── C. Card 1: Player Name Search with Autocomplete ─── */}
        <View style={styles.cardContainer}>
          <Text style={styles.fieldLabel}>
            <Text style={styles.asterisk}>* </Text>{tr(tr('اسم اللاعب'))}
          </Text>

          {/* Search Input Box */}
          <View style={styles.searchInputBox}>
            {/* Clear Button (Left) */}
            {searchQuery.length > 0 ? (
              <Pressable onPress={handleClearSearch} style={styles.clearBtn}>
                <X size={16} color="#94A3B8" />
              </Pressable>
            ) : (
              <View style={{ width: 16 }} />
            )}

            {/* Input (RTL) */}
            <TextInput
              style={styles.searchInput}
              placeholder={tr('اكتب اسم اللاعب...')}
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={(text) => {
                setSearchQuery(text);
                setSelectedPlayer(null);
              }}
              textAlign="right"
            />

            {/* Search Icon (Right) */}
            {loadingSearch ? (
              <ActivityIndicator size="small" color="#101418" />
            ) : (
              <Search size={20} color="#101418" strokeWidth={2.5} />
            )}
          </View>

          {/* Autocomplete Suggestions List */}
          {suggestions.length > 0 && (
            <View style={styles.suggestionsList}>
              {suggestions.map((item) => {
                const isSelected = selectedPlayer?.id === item.id;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => handleSelectPlayer(item)}
                    style={[
                      styles.suggestionRow,
                      isSelected && styles.suggestionRowSelected,
                    ]}
                  >
                    {/* Left: UserPlus Icon */}
                    <View style={styles.suggestionActionWrap}>
                      <UserPlus
                        size={18}
                        color={isSelected ? '#00875A' : '#94A3B8'}
                        strokeWidth={2}
                      />
                    </View>

                    {/* Middle: Player Name & Subtitle */}
                    <View style={styles.suggestionTextsWrap}>
                      <Text
                        style={[
                          styles.suggestionName,
                          isSelected && styles.suggestionNameSelected,
                        ]}
                      >
                        {item.name}
                      </Text>
                      <Text style={styles.suggestionSubtitle}>
                        {tr('مسجل في AJI NQSSRO')}
                      </Text>
                    </View>

                    {/* Right: Avatar */}
                    <View style={styles.suggestionAvatarWrap}>
                      <Avatar uri={item.avatar_url} name={item.name} size="md" />
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>

        {/* ─── E. Card 3: Position Selector ─── */}
        <View style={styles.cardContainer}>
          <Text style={styles.fieldLabel}>
            <Text style={styles.asterisk}>* </Text>{tr(tr('المركز'))}
          </Text>

          {/* Position Selector Trigger */}
          <Pressable
            onPress={() => setShowPositionPicker(true)}
            style={styles.positionSelectorBox}
          >
            {/* Left: Dropdown Chevron */}
            <ChevronDown size={20} color="#101418" strokeWidth={2.5} />

            {/* Right: Value or Placeholder + Pitch Icon */}
            <View style={styles.positionValueRow}>
              <Text
                style={[
                  styles.positionSelectorText,
                  !selectedPosition && styles.positionPlaceholderText,
                ]}
              >
                {selectedPosition
                  ? POSITION_OPTIONS.find((o) => o.key === selectedPosition)?.label || selectedPosition
                  : tr('اختر مركز اللاعب')}
              </Text>
              <PitchIcon size={22} color="#101418" />
            </View>
          </Pressable>
        </View>

        {/* ─── F. Main Action Button: إضافة اللاعب ─── */}
        <Pressable
          onPress={handleAddPlayer}
          disabled={submitting}
          style={({ pressed }) => [
            styles.addPlayerCTA,
            submitting && styles.btnDisabled,
            pressed && styles.btnPressed,
          ]}
        >
          {submitting ? (
            <ActivityIndicator size="small" color="#101418" />
          ) : (
            <>
              <Text style={styles.addPlayerCTAText}>{tr(tr('إضافة اللاعب'))}</Text>
              <UserPlus size={22} color="#101418" strokeWidth={2.5} />
            </>
          )}
        </Pressable>
      </ScrollView>

      {/* Position Picker Modal */}
      <Modal visible={showPositionPicker} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.pickerModalCard}>
            <View style={styles.pickerModalHeader}>
              <Pressable onPress={() => setShowPositionPicker(false)}>
                <X size={20} color="#64748B" />
              </Pressable>
              <Text style={styles.pickerModalTitle}>{tr(tr('اختر مركز اللاعب'))}</Text>
            </View>

            <View style={styles.pickerOptionsList}>
              {POSITION_OPTIONS.map((pos) => {
                const isSelected = selectedPosition === pos.key;
                return (
                  <Pressable
                    key={pos.key}
                    onPress={() => {
                      setSelectedPosition(pos.key);
                      setShowPositionPicker(false);
                    }}
                    style={[
                      styles.pickerOptionBtn,
                      isSelected && styles.pickerOptionBtnActive,
                    ]}
                  >
                    {isSelected && <Check size={18} color="#101418" strokeWidth={3} />}
                    <View style={styles.pickerOptionTextWrap}>
                      <Text
                        style={[
                          styles.pickerOptionText,
                          isSelected && styles.pickerOptionTextActive,
                        ]}
                      >
                        {pos.label}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ── Stylesheet ──────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F2F4F5',
  },
  scrollContent: {
    paddingHorizontal: 16,
  },

  // ── A. Header ──

  // ── B. Page Title Block ──
  titleBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  titleTextsCol: {
    alignItems: 'flex-end',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  titleText: {
    fontSize: 21,
    fontWeight: '900',
    color: '#0B192C',
    textAlign: 'right',
  },
  subtitleText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
    marginTop: 2,
    textAlign: 'right',
  },

  // ── Common Card Container ──
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0B192C',
    textAlign: 'right',
    marginBottom: 8,
  },
  asterisk: {
    color: '#EF4444',
  },

  // ── C. Search Input Box ──
  searchInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#A8FF24',
    height: 50,
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  clearBtn: {
    padding: 4,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: '#0B192C',
    paddingHorizontal: 8,
  },

  // Suggestions List
  suggestionsList: {
    gap: 6,
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
  },
  suggestionRowSelected: {
    backgroundColor: '#D9FBE8',
  },
  suggestionActionWrap: {
    width: 28,
    alignItems: 'flex-start',
  },
  suggestionTextsWrap: {
    flex: 1,
    alignItems: 'flex-end',
    paddingHorizontal: 10,
  },
  suggestionName: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0B192C',
    textAlign: 'right',
  },
  suggestionNameSelected: {
    color: '#00875A',
    fontWeight: '900',
  },
  suggestionSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    color: '#64748B',
    marginTop: 2,
    textAlign: 'right',
  },
  suggestionAvatarWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1.5,
    borderColor: '#A8FF24',
    overflow: 'hidden',
    backgroundColor: '#ECFDF5',
  },

  // ── D. Player Photo Card ──

  // ── E. Position Selector ──
  positionSelectorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#A8FF24',
    height: 50,
    paddingHorizontal: 14,
  },
  positionValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  positionSelectorText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0B192C',
  },
  positionPlaceholderText: {
    color: '#94A3B8',
    fontWeight: '600',
  },

  // ── F. Main Action Button: إضافة اللاعب ──
  addPlayerCTA: {
    backgroundColor: '#A8FF24',
    borderRadius: 16,
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#00875A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
    marginTop: 8,
    marginBottom: 16,
  },
  addPlayerCTAText: {
    fontSize: 17,
    fontWeight: '900',
    color: '#101418',
  },

  // Modal Styles
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  pickerModalCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  pickerModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 10,
  },
  pickerModalTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0B192C',
  },
  pickerOptionsList: {
    gap: 8,
  },
  pickerOptionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#F2F4F5',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  pickerOptionBtnActive: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A8FF24',
  },
  pickerOptionTextWrap: {
    flex: 1,
    alignItems: 'flex-end',
  },
  pickerOptionText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#475569',
  },
  pickerOptionTextActive: {
    color: '#00875A',
    fontWeight: '900',
  },

  // Helper
  btnPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  btnDisabled: {
    opacity: 0.6,
  },
});
