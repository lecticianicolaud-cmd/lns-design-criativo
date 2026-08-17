import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { auth } from '../firebase';
import { AgendaEvent } from '../types';

let cachedAccessToken: string | null = null;

export const setCachedAccessToken = (token: string | null) => {
  cachedAccessToken = token;
};

export const getCachedAccessToken = () => {
  return cachedAccessToken;
};

/**
 * Initiates Google Auth popup specifically requesting Google Calendar scopes
 */
export async function connectGoogleCalendar(): Promise<{ userEmail: string; accessToken: string }> {
  if (!auth) {
    throw new Error('Firebase Auth não está inicializado.');
  }

  const provider = new GoogleAuthProvider();
  // Request full Google Calendar scope
  provider.addScope('https://www.googleapis.com/auth/calendar');
  provider.addScope('https://www.googleapis.com/auth/calendar.events');

  try {
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    
    if (!credential || !credential.accessToken) {
      throw new Error('Não foi possível obter o Token de Acesso do Google Calendar.');
    }

    cachedAccessToken = credential.accessToken;
    const userEmail = result.user.email || 'utilizador@google.com';
    
    // Save connection indicator locally (non-sensitive info)
    localStorage.setItem('lns_gcal_connected_email', userEmail);
    window.dispatchEvent(new Event('lns_gcal_status_changed'));

    return {
      userEmail,
      accessToken: cachedAccessToken
    };
  } catch (error: any) {
    console.error('Erro na conexão com o Google Calendar:', error);
    throw error;
  }
}

export function getConnectedGoogleEmail(): string | null {
  return localStorage.getItem('lns_gcal_connected_email');
}

export function disconnectGoogleCalendar(): void {
  cachedAccessToken = null;
  localStorage.removeItem('lns_gcal_connected_email');
  window.dispatchEvent(new Event('lns_gcal_status_changed'));
}

/**
 * Creates a single event on the user's primary Google Calendar
 */
export async function createGoogleCalendarEvent(
  event: Partial<AgendaEvent>,
  accessToken: string,
  timezone: string = 'UTC'
): Promise<{ id: string; htmlLink?: string }> {
  const dateStr = event.date || new Date().toISOString().split('T')[0];
  const timeStr = event.time || '09:00';

  // Calculate start & end ISO strings
  const startDateTime = new Date(`${dateStr}T${timeStr}:00`);
  const endDateTime = new Date(startDateTime.getTime() + 60 * 60 * 1000); // 1 hour duration

  const payload = {
    summary: `${event.title || 'Agendamento LNS'} ${event.clientName ? `(${event.clientName})` : ''}`,
    description: `Agendamento gerado via LNS Creative Design System.\nTipo: ${event.type || 'Geral'}\nEstado: ${event.status || 'Pendente'}\nProgresso: ${event.progress ?? 0}%\nNotas: ${event.notes || 'N/A'}`,
    start: {
      dateTime: startDateTime.toISOString(),
      timeZone: timezone,
    },
    end: {
      dateTime: endDateTime.toISOString(),
      timeZone: timezone,
    },
    reminders: {
      useDefault: true
    }
  };

  const response = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error?.message || `Falha na API Google Calendar (${response.status})`);
  }

  const data = await response.json();
  return {
    id: data.id,
    htmlLink: data.htmlLink
  };
}

/**
 * Syncs multiple agenda events to primary Google Calendar
 */
export async function syncAgendaEventsToGoogleCalendar(
  events: AgendaEvent[],
  accessToken: string,
  timezone: string = 'UTC'
): Promise<{ successCount: number; failedCount: number }> {
  let successCount = 0;
  let failedCount = 0;

  for (const ev of events) {
    try {
      await createGoogleCalendarEvent(ev, accessToken, timezone);
      successCount++;
    } catch (err) {
      console.error(`Erro ao sincronizar evento ${ev.id}:`, err);
      failedCount++;
    }
  }

  return { successCount, failedCount };
}

/**
 * Fetches upcoming events from user's primary Google Calendar
 */
export async function fetchGoogleCalendarEvents(
  accessToken: string
): Promise<any[]> {
  const now = new Date().toISOString();
  const url = `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${encodeURIComponent(
    now
  )}&maxResults=20&orderBy=startTime&singleEvents=true`;

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`
    }
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error?.message || `Erro ao carregar Google Calendar (${response.status})`);
  }

  const data = await response.json();
  return data.items || [];
}
