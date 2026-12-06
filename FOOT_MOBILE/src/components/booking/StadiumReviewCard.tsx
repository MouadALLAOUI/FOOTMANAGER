import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { getApiErrorMessage } from '@/api/errors';
import { useReviewStadium } from '@/api/stadiumReviews';
import { Star } from '@/components/icons';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { SubmitStatus, submitState } from '@/components/ui/SubmitStatus';
import { tr } from '@/i18n/tr';
import { spacing } from '@/theme/spacing';
import { useTheme } from '@/theme/ThemeProvider';

/** Rate the pitch after a booking. The server accepts one review per booking. */
export function StadiumReviewCard({ stadiumId, bookingId }: { stadiumId: number | string; bookingId: number | string }): React.JSX.Element {
  const { colors } = useTheme();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const review = useReviewStadium(stadiumId, bookingId);
  const send = () => review.mutate({ overall_rating: rating, comment: comment.trim() || undefined });
  const done = review.isSuccess;

  return (
    <Card>
      <AppText variant="h3" style={{ marginBottom: spacing.xs }}>{tr('قيّم الملعب')}</AppText>
      <AppText variant="caption" muted style={{ marginBottom: spacing.md }}>{tr('رأيك يساعد الفرق الأخرى على الاختيار.')}</AppText>
      <View style={styles.stars} accessibilityRole="radiogroup">
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable
            key={n}
            onPress={() => setRating(n)}
            disabled={done}
            hitSlop={6}
            accessibilityRole="radio"
            accessibilityState={{ selected: rating === n }}
            accessibilityLabel={`${n} / 5`}
          >
            <Star size={34} color={n <= rating ? colors.primary : colors.border} fill={n <= rating ? colors.primary : 'transparent'} />
          </Pressable>
        ))}
      </View>
      <Input
        placeholder={tr('تعليق (اختياري)')}
        value={comment}
        onChangeText={setComment}
        multiline
        editable={!done}
        containerStyle={{ marginVertical: spacing.md }}
      />
      {!done ? <Button title={tr('إرسال التقييم')} onPress={send} disabled={rating < 1} loading={review.isPending} fullWidth /> : null}
      <View style={{ marginTop: spacing.sm }}>
        <SubmitStatus state={submitState(review)} error={review.error ? getApiErrorMessage(review.error) : undefined} onRetry={send} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  stars: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm },
});
