import { useEffect, useState, useCallback } from 'react';
import {
  unreadMessagesCount,
  unreadAlertsCount,
  activeAnnouncements,
  getMyDiet,
  getMyPayments,
  getMyBMI,
  listActiveOffers,
  upcomingHolidays,
} from '../services/api';

/**
 * Generic "new since last seen" tracker.
 * `latestTime` is the most recent server timestamp (e.g. created_at).
 * `seenKey` is the localStorage key that stores the last-viewed timestamp.
 * Returns true if there's something newer.
 */
function isNewSince(latestTime, seenKey) {
  if (!latestTime) return false;
  const seen = localStorage.getItem(seenKey) || '';
  return latestTime > seen;
}

/**
 * Counts items added after the seen marker.
 * Items must have a comparable timestamp field.
 */
function countNew(items, seenKey, getTime) {
  if (!items || items.length === 0) return 0;
  const seen = localStorage.getItem(seenKey) || '';
  if (!seen) return items.length;
  return items.filter(it => {
    const t = getTime(it);
    return t && t > seen;
  }).length;
}

/**
 * Tracks all "new content" indicators for the customer portal.
 * Polls every 60 seconds while page is visible.
 */
export function useNotifications(userId) {
  const [counts, setCounts] = useState({
    messages: 0,
    alerts: 0,
    announcements: 0,
    dietNew: false,
    paymentsNew: 0,
    bmiNew: false,
    lockerNew: false,
    offersNew: 0,
    holidaysNew: 0,
    total: 0,
  });

  const refresh = useCallback(async () => {
    if (!userId) return;

    let messages = 0, alerts = 0, announcements = 0, paymentsNew = 0, offersNew = 0, holidaysNew = 0;
    let dietNew = false, bmiNew = false, lockerNew = false;

    // Run all in parallel for speed
    const [
      msgRes, alertRes, annRes, dietRes, payRes, bmiRes, offerRes, holRes
    ] = await Promise.allSettled([
      unreadMessagesCount(),
      unreadAlertsCount(),
      activeAnnouncements(),
      getMyDiet(userId),
      getMyPayments({ customer_id: userId }),
      getMyBMI(userId),
      listActiveOffers(),
      upcomingHolidays(),
    ]);

    // Messages — server tracks unread
    if (msgRes.status === 'fulfilled') {
      messages = msgRes.value.data.count || 0;
    }

    // Alerts — server tracks unread
    if (alertRes.status === 'fulfilled') {
      alerts = alertRes.value.data.count || 0;
    }

    // Announcements — client tracks seen IDs
    if (annRes.status === 'fulfilled') {
      const list = annRes.value.data.announcements || [];
      let seenIds = [];
      try { seenIds = JSON.parse(localStorage.getItem('svg_customer_seen_announcements') || '[]'); } catch (e) {}
      announcements = list.filter(a => !seenIds.includes(a.announcement_id)).length;
    }

    // Diet chart — client tracks seen-at timestamp
    if (dietRes.status === 'fulfilled') {
      const meals = dietRes.value.data.diet || [];
      const latest = meals.reduce((mx, m) => {
        const t = m.updated_at || m.created_at;
        return t && t > mx ? t : mx;
      }, '');
      dietNew = isNewSince(latest, 'svg_customer_diet_seen_at');
    }

    // Payments — count receipts since last view
    if (payRes.status === 'fulfilled') {
      const payments = payRes.value.data.payments || [];
      paymentsNew = countNew(payments, 'svg_customer_payments_seen_at', p => p.payment_date || p.created_at);
    }

    // BMI — flag if any reading newer than seen-at
    if (bmiRes.status === 'fulfilled') {
      const history = bmiRes.value.data.history || [];
      const latest = history.reduce((mx, b) => {
        const t = b.measured_at || b.created_at;
        return t && t > mx ? t : mx;
      }, '');
      bmiNew = isNewSince(latest, 'svg_customer_bmi_seen_at');
    }

    // Locker — flag when new assignment
    if (payRes.status === 'fulfilled') {
      // We use profile.locker info; for simplicity check assigned_at via separate API later
      // For now we'll piggyback on alerts which include locker_assigned type
    }

    // Offers — count new since last view
    if (offerRes.status === 'fulfilled') {
      const offers = offerRes.value.data.offers || [];
      offersNew = countNew(offers, 'svg_customer_offers_seen_at', o => o.created_at);
    }

    // Holidays — count new since last view (only future ones)
    if (holRes.status === 'fulfilled') {
      const holidays = holRes.value.data.holidays || [];
      holidaysNew = countNew(holidays, 'svg_customer_holidays_seen_at', h => h.created_at);
    }

    const total = messages + alerts + announcements + paymentsNew + offersNew + holidaysNew
                  + (dietNew ? 1 : 0) + (bmiNew ? 1 : 0) + (lockerNew ? 1 : 0);

    setCounts({
      messages, alerts, announcements,
      dietNew, paymentsNew, bmiNew, lockerNew,
      offersNew, holidaysNew, total
    });
  }, [userId]);

  useEffect(() => {
    refresh();
    const interval = setInterval(() => {
      if (!document.hidden) refresh();
    }, 60000);
    const onVisibility = () => { if (!document.hidden) refresh(); };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [refresh]);

  // Mark helpers — call from each page when the user has viewed it
  const now = () => new Date().toISOString();
  const markAnnouncementsSeen = useCallback(async () => {
    try {
      const r = await activeAnnouncements();
      const ids = (r.data.announcements || []).map(a => a.announcement_id);
      localStorage.setItem('svg_customer_seen_announcements', JSON.stringify(ids));
      refresh();
    } catch (e) {}
  }, [refresh]);
  const markDietSeen = useCallback(() => { localStorage.setItem('svg_customer_diet_seen_at', now()); refresh(); }, [refresh]);
  const markPaymentsSeen = useCallback(() => { localStorage.setItem('svg_customer_payments_seen_at', now()); refresh(); }, [refresh]);
  const markBmiSeen = useCallback(() => { localStorage.setItem('svg_customer_bmi_seen_at', now()); refresh(); }, [refresh]);
  const markOffersSeen = useCallback(() => { localStorage.setItem('svg_customer_offers_seen_at', now()); refresh(); }, [refresh]);
  const markHolidaysSeen = useCallback(() => { localStorage.setItem('svg_customer_holidays_seen_at', now()); refresh(); }, [refresh]);

  return {
    counts, refresh,
    markAnnouncementsSeen, markDietSeen, markPaymentsSeen,
    markBmiSeen, markOffersSeen, markHolidaysSeen,
  };
}
