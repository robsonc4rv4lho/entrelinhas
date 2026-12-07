import { VAPID_PUBLIC_KEY } from "./_publicConfigs";
import { postWellbeingPush } from "../endpoints/wellbeing_push_POST.schema";

export const SHOW_NOTIFICATIONS_WHILE_APP_OPEN = true;

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
   10	  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
   11	}
   12	
   13	type NativePushSubscription =
   14	  | { fcmToken: string; platform: string }
   15	  | { apnsToken: string; platform: string };
   16	
   17	type NativeNotification = {
   18	  id?: string;
   19	  title?: string;
   20	  body?: string;
   21	  data?: Record<string, unknown>;
   22	};
   23	
   24	type NativePluginEvent = NativeNotification & {
   25	  token?: string;
   26	  value?: string;
   27	  error?: unknown;
   28	  actionId?: string;
   29	  inputValue?: string;
   30	  notification?: NativeNotification;
   31	};
   32	
   33	type NativeListenerHandle = { remove: () => Promise<void> | void };
   34	type NativeListenerResult = NativeListenerHandle | Promise<NativeListenerHandle>;
   35	
   36	function removeNativeListeners(handles: NativeListenerResult[]): void {
   37	  handles.forEach((handle) => {
   38	    Promise.resolve(handle)
   39	      .then((resolved) => {
   40	        if (resolved && typeof resolved.remove === "function") {
   41	          return resolved.remove();
   42	        }
   43	      })
   44	      .catch(() => {});
   45	  });
   46	}
   47	
   48	type CapacitorFirebaseMessaging = {
   49	  requestPermissions: () => Promise<{ receive: string }>;
   50	  getToken: () => Promise<{ token: string }>;
   51	  deleteToken?: () => Promise<void>;
   52	  removeAllDeliveredNotifications?: () => Promise<void>;
   53	  addListener: (
   54	    event: string,
   55	    cb: (data: NativePluginEvent) => void,
   56	  ) => NativeListenerResult;
   57	};
   58	
   59	function getFirebaseMessaging(): CapacitorFirebaseMessaging | null {
   60	  const cap = (globalThis as unknown as {
   61	    Capacitor?: {
   62	      isNativePlatform?: () => boolean;
   63	      Plugins?: { FirebaseMessaging?: CapacitorFirebaseMessaging };
   64	    };
   65	  }).Capacitor;
   66	  if (!cap || !cap.isNativePlatform || !cap.isNativePlatform()) return null;
   67	  return (cap.Plugins && cap.Plugins.FirebaseMessaging) || null;
   68	}
   69	
   70	type CapacitorPushNotifications = {
   71	  requestPermissions: () => Promise<{ receive: string }>;
   72	  register: () => Promise<void>;
   73	  unregister?: () => Promise<void>;
   74	  removeAllDeliveredNotifications?: () => Promise<void>;
   75	  addListener: (
   76	    event: string,
   77	    cb: (data: NativePluginEvent) => void,
   78	  ) => NativeListenerResult;
   79	};
   80	
   81	function getPushNotifications(): CapacitorPushNotifications | null {
   82	  const cap = (globalThis as unknown as {
   83	    Capacitor?: {
   84	      isNativePlatform?: () => boolean;
   85	      Plugins?: { PushNotifications?: CapacitorPushNotifications };
   86	    };
   87	  }).Capacitor;
   88	  if (!cap || !cap.isNativePlatform || !cap.isNativePlatform()) return null;
   89	  return (cap.Plugins && cap.Plugins.PushNotifications) || null;
   90	}
   91	
   92	function getNativePlatform(): string {
   93	  const cap = (globalThis as unknown as {
   94	    Capacitor?: { getPlatform?: () => string };
   95	  }).Capacitor;
   96	  return cap && cap.getPlatform ? cap.getPlatform() : "unknown";
   97	}
   98	
   99	function subscribeNative(
  100	  fm: CapacitorFirebaseMessaging,
  101	): Promise<NativePushSubscription | null> {
  102	  return new Promise((resolve) => {
  103	    let settled = false;
  104	    const handles: NativeListenerResult[] = [];
  105	    const finish = (value: NativePushSubscription | null) => {
  106	      if (settled) return;
  107	      settled = true;
  108	      removeNativeListeners(handles);
  109	      resolve(value);
  110	    };
  111	    const finishToken = (token: string | undefined) => {
  112	      if (token) finish({ fcmToken: token, platform: getNativePlatform() });
  113	    };
  114	    handles.push(
  115	      fm.addListener("tokenReceived", (data) => finishToken(data && data.token)),
  116	    );
  117	    const tryGetToken = (attempt: number) => {
  118	      fm.getToken()
  119	        .then((result) => finishToken(result && result.token))
  120	        .catch(() => {
  121	          if (attempt < 5 && !settled) {
  122	            setTimeout(() => tryGetToken(attempt + 1), 2000);
  123	          }
  124	        });
  125	    };
  126	    fm.requestPermissions()
  127	      .then((permission) => {
  128	        if (permission.receive !== "granted") {
  129	          finish(null);
  130	          return;
  131	        }
  132	        tryGetToken(0);
  133	      })
  134	      .catch(() => finish(null));
  135	    setTimeout(() => finish(null), 20000);
  136	  });
  137	}
  138	
  139	function subscribeNativeApns(
  140	  pn: CapacitorPushNotifications,
  141	): Promise<NativePushSubscription | null> {
  142	  return new Promise((resolve) => {
  143	    let settled = false;
  144	    let attempts = 0;
  145	    const handles: NativeListenerResult[] = [];
  146	    const finish = (value: NativePushSubscription | null) => {
  147	      if (settled) return;
  148	      settled = true;
  149	      removeNativeListeners(handles);
  150	      resolve(value);
  151	    };
  152	    handles.push(
  153	      pn.addListener("registration", (data) => {
  154	        if (data && data.value) {
  155	          finish({ apnsToken: data.value, platform: getNativePlatform() });
  156	        }
  157	      }),
  158	    );
  159	    handles.push(
  160	      pn.addListener("registrationError", () => {
  161	        if (settled) return;
  162	        attempts += 1;
  163	        if (attempts < 5) {
  164	          setTimeout(() => {
  165	            pn.register().catch(() => finish(null));
  166	          }, 2000);
  167	        } else {
  168	          finish(null);
  169	        }
  170	      }),
  171	    );
  172	    pn.requestPermissions()
  173	      .then((permission) => {
  174	        if (permission.receive !== "granted") {
  175	          finish(null);
  176	          return;
  177	        }
  178	        return pn.register().catch(() => finish(null));
  179	      })
  180	      .catch(() => finish(null));
  181	    setTimeout(() => finish(null), 20000);
  182	  });
  183	}
  184	
  185	export async function subscribeToPush(): Promise<
  186	  PushSubscriptionJSON | NativePushSubscription | null
  187	> {
  188	  const firebaseMessaging = getFirebaseMessaging();
  189	  if (firebaseMessaging) {
  190	    return subscribeNative(firebaseMessaging);
  191	  }
  192	  const pushNotifications = getPushNotifications();
  193	  if (pushNotifications) {
  194	    return subscribeNativeApns(pushNotifications);
  195	  }
  196	  if (!("serviceWorker" in navigator) || !("PushManager" in window)) return null;
  197	  const registration = await navigator.serviceWorker.register("/floot-push-sw.js", {
  198	    scope: "/floot-push-sdk/",
  199	  });
  200	  if ((await Notification.requestPermission()) !== "granted") return null;
  201	  const applicationServerKey = urlBase64ToUint8Array(VAPID_PUBLIC_KEY);
  202	  let subscription = await registration.pushManager.getSubscription();
  203	  if (subscription) {
  204	    const existingKey = subscription.options?.applicationServerKey;
  205	    const sameKey =
  206	      !!existingKey &&
  207	      new Uint8Array(existingKey).toString() === applicationServerKey.toString();
  208	    if (!sameKey) {
  209	      await subscription.unsubscribe();
  210	      subscription = null;
  211	    }
  212	  }
  213	  if (!subscription) {
  214	    subscription = await registration.pushManager.subscribe({
  215	      userVisibleOnly: true,
  216	      applicationServerKey: new Uint8Array(applicationServerKey).buffer,
  217	    });
  218	  }
  219	  return subscription.toJSON();
  220	}
  221	
  222	const pushStateHandlers = new Set<(enabled: boolean) => void>();
  223	
  224	function emitPushState(enabled: boolean): void {
  225	  pushStateHandlers.forEach((handler) => handler(enabled));
  226	}
  227	
  228	export function onPushEnabledChange(
  229	  handler: (enabled: boolean) => void,
  230	): () => void {
  231	  pushStateHandlers.add(handler);
  232	  return () => {
  233	    pushStateHandlers.delete(handler);
  234	  };
  235	}
  236	
  237	const PUSH_OPT_IN_KEY = "floot-push-opt-in";
  238	const PUSH_IDENTITY_KEY = "floot-push-identity";
  239	
  240	function readPushLocal(key: string): string | null {
  241	  try {
  242	    return typeof localStorage === "undefined" ? null : localStorage.getItem(key);
  243	  } catch {
  244	    return null;
  245	  }
  246	}
  247	
  248	function writePushLocal(key: string, value: string | null): void {
  249	  try {
  250	    if (typeof localStorage === "undefined") return;
  251	    if (value === null) localStorage.removeItem(key);
  252	    else localStorage.setItem(key, value);
  253	  } catch {
  254	    return;
  255	  }
  256	}
  257	
  258	function subscriptionIdentity(
  259	  sub: PushSubscriptionJSON | NativePushSubscription,
  260	): string | null {
  261	  return (
  262	    (sub as PushSubscriptionJSON).endpoint ||
  263	    (sub as { fcmToken?: string }).fcmToken ||
  264	    (sub as { apnsToken?: string }).apnsToken ||
  265	    null
  266	  );
  267	}
  268	
  269	function isPushOptedIn(): boolean {
  270	  return readPushLocal(PUSH_OPT_IN_KEY) === "1";
  271	}
  272	
  273	export async function enablePush(): Promise<void> {
  274	  const subscription = await subscribeToPush();
  275	  if (!subscription) return;
  276	
  277	  const identity = subscriptionIdentity(subscription);
  278	  if (!identity) return;
  279	  const previousIdentity = readPushLocal(PUSH_IDENTITY_KEY);
  280	  if (previousIdentity && previousIdentity !== identity) {
  281	    // The subscription rotated — DELETE the OLD one (previousIdentity) from your
  282	    // server so pushes stop failing against the dead endpoint.
  283	    await postWellbeingPush({ action: "delete", identity: previousIdentity });
  284	  }
  285	
  286	  // Save the new subscription to your server, keyed by its identity.
  287	  await postWellbeingPush({ action: "upsert", subscription: subscription as unknown as Record<string, unknown> });
  288	
  289	  writePushLocal(PUSH_IDENTITY_KEY, identity);
  290	  writePushLocal(PUSH_OPT_IN_KEY, "1");
  291	  emitPushState(true);
  292	}
  293	
  294	export async function unsubscribeFromPush(): Promise<boolean> {
  295	  const firebaseMessaging = getFirebaseMessaging();
  296	  if (firebaseMessaging) {
  297	    if (firebaseMessaging.deleteToken) {
  298	      await firebaseMessaging.deleteToken().catch(() => {});
  299	    }
  300	    return true;
  301	  }
  302	  const pushNotifications = getPushNotifications();
  303	  if (pushNotifications) {
  304	    if (pushNotifications.unregister) {
  305	      await pushNotifications.unregister().catch(() => {});
  306	    }
  307	    return true;
  308	  }
  309	  const registration = await navigator.serviceWorker.getRegistration("/floot-push-sdk/");
  310	  const subscription = await registration?.pushManager.getSubscription();
  311	  if (!subscription) return false;
  312	  return subscription.unsubscribe();
  313	}
  314	
  315	export async function disablePush(options: { disableReminder?: boolean } = {}): Promise<void> {
  316	  const currentIdentity = readPushLocal(PUSH_IDENTITY_KEY);
  317	  await unsubscribeFromPush();
  318	
  319	  // Remove only this device's subscription so other signed-in devices keep their own registrations.
  320	  try {
  321	    await postWellbeingPush({ action: "delete", identity: currentIdentity || "no-current-device", reminderEnabled: options.disableReminder === false ? undefined : false });
  322	  } catch {
  323	    // Keep the local opt-out even if the network is unavailable.
  324	  }
  325	
  326	  writePushLocal(PUSH_OPT_IN_KEY, null);
  327	  writePushLocal(PUSH_IDENTITY_KEY, null);
  328	  emitPushState(false);
  329	}
  330	
  331	// Sets the app-icon badge on THIS device to the user's total unread count
  332	// (0 clears it). Call it when the app opens or resumes and after marking
  333	// things read. The user's OTHER devices are brought in line by the server: a
  334	// badge sync, sendPushNotifications(subs, { badgeCount }) with no title.
  335	// - Web (installed PWA): sets the number directly.
  336	// - Native: there is no local badge API. At 0 the delivered notifications are
  337	//   cleared, which removes the Android dot; the iOS number is set by the
  338	//   server's badge sync, so include this device's subscription in it.
  339	export async function setBadgeCount(count: number): Promise<void> {
  340	  const total = Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
  341	  const native = getFirebaseMessaging() ?? getPushNotifications();
  342	  if (native) {
  343	    if (total === 0 && native.removeAllDeliveredNotifications) {
  344	      await native.removeAllDeliveredNotifications().catch(() => {});
  345	    }
  346	    return;
  347	  }
  348	  try {
  349	    const nav = navigator as Navigator & {
  350	      setAppBadge?: (n?: number) => Promise<void>;
  351	      clearAppBadge?: () => Promise<void>;
  352	    };
  353	    if (total > 0 && nav.setAppBadge) await nav.setAppBadge(total);
  354	    else if (total === 0 && nav.clearAppBadge) await nav.clearAppBadge();
  355	  } catch {
  356	    return;
  357	  }
  358	}
  359	
  360	// This device's push identity: the key its subscription is stored under (the
  361	// web endpoint, or the native token), or null when push is off here. Send it
  362	// with every request that changes the unread count, and pass it to the
  363	// server's badge sync as fromDevice: this device sets its own badge
  364	// (setBadgeCount), so it is not sent the web notice.
  365	export async function getPushIdentity(): Promise<string | null> {
  366	  if (getFirebaseMessaging() ?? getPushNotifications()) {
  367	    return readPushLocal(PUSH_IDENTITY_KEY);
  368	  }
  369	  try {
  370	    if (!("serviceWorker" in navigator)) return null;
  371	    const registration = await navigator.serviceWorker.getRegistration("/floot-push-sdk/");
  372	    const subscription = await registration?.pushManager.getSubscription();
  373	    return subscription ? subscription.endpoint : null;
  374	  } catch {
  375	    return null;
  376	  }
  377	}
  378	
  379	export type PushMessagePayload = {
  380	  title?: string;
  381	  body?: string;
  382	  url?: string;
  383	  icon?: string;
  384	  tag?: string;
  385	  data?: Record<string, unknown>;
  386	  showWhenFocused?: boolean;
  387	  badgeCount?: number;
  388	  actions?: { action: string; title: string; icon?: string; url?: string }[];
  389	};
  390	
  391	const pushMessageHandlers = new Set<(payload: PushMessagePayload) => void>();
  392	
  393	function dispatchPushMessage(payload: PushMessagePayload): void {
  394	  pushMessageHandlers.forEach((handler) => {
  395	    try {
  396	      handler(payload);
  397	    } catch {}
  398	  });
  399	}
  400	
  401	function parseFlootData(data: Record<string, unknown>): Record<string, unknown> {
  402	  if (typeof data.floot !== "string") return {};
  403	  try {
  404	    return JSON.parse(data.floot) as Record<string, unknown>;
  405	  } catch {
  406	    return {};
  407	  }
  408	}
  409	
  410	function nativeNotificationToPayload(
  411	  notification: NativeNotification,
  412	): PushMessagePayload {
  413	  const data = notification.data ?? {};
  414	  const payload: PushMessagePayload = { data: parseFlootData(data) };
  415	  if (typeof notification.title === "string") payload.title = notification.title;
  416	  if (typeof notification.body === "string") payload.body = notification.body;
  417	  if (typeof data.url === "string") payload.url = data.url;
  418	  return payload;
  419	}
  420	
  421	// A badge sync (sendPushNotifications with a badgeCount and no title) only
  422	// moves the app-icon badge. It is not a message, so it never reaches
  423	// onPushMessage handlers.
  424	function isNativeBadgeSync(notification: NativeNotification): boolean {
  425	  return !!notification.data && notification.data.flootBadgeSync === "1";
  426	}
  427	
  428	function handleNativeNotificationReceived(event: NativePluginEvent): void {
  429	  const notification = (event && (event.notification || event)) || {};
  430	  if (isNativeBadgeSync(notification)) return;
  431	  dispatchPushMessage(nativeNotificationToPayload(notification));
  432	}
  433	
  434	let pushMessageConsumptionReady = false;
  435	function setupPushMessageConsumption(): void {
  436	  if (pushMessageConsumptionReady) return;
  437	  pushMessageConsumptionReady = true;
  438	  if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
  439	    navigator.serviceWorker.addEventListener("message", (event: MessageEvent) => {
  440	      const data = event.data;
  441	      if (data && data.type === "floot-push") {
  442	        if (data.payload && data.payload.badgeSync === true) return;
  443	        dispatchPushMessage((data.payload ?? {}) as PushMessagePayload);
  444	      }
  445	    });
  446	  }
  447	  const firebaseMessaging = getFirebaseMessaging();
  448	  if (firebaseMessaging) {
  449	    firebaseMessaging.addListener(
  450	      "notificationReceived",
  451	      handleNativeNotificationReceived,
  452	    );
  453	  }
  454	  const pushNotifications = getPushNotifications();
  455	  if (pushNotifications) {
  456	    pushNotifications.addListener(
  457	      "pushNotificationReceived",
  458	      handleNativeNotificationReceived,
  459	    );
  460	  }
  461	}
  462	
  463	// Fires whenever a push arrives while at least one app window is open. Use it to
  464	// present the notification in-app (toast, badge, live refresh) instead of / on
  465	// top of the OS banner. `showWhenFocused: false` on the sent payload asks the
  466	// service worker to skip the OS banner while the app is focused — BEST-EFFORT
  467	// ONLY: current Apple OSes (iOS/macOS 18.4+) can render the banner at the
  468	// system level without running the service worker, so there the flag cannot
  469	// suppress it and this handler may not fire for that push. The reliable
  470	// "don't alert me for what I'm already reading" behavior is to not SEND the
  471	// push to actively-reading recipients (server-side presence + deferred
  472	// read re-check — see the push skill).
  473	// Returns a cleanup function that removes the listener.
  474	export function onPushMessage(
  475	  handler: (payload: PushMessagePayload) => void,
  476	): () => void {
  477	  setupPushMessageConsumption();
  478	  pushMessageHandlers.add(handler);
  479	  return () => {
  480	    pushMessageHandlers.delete(handler);
  481	  };
  482	}
  483	
  484	export type NotificationClickEvent = {
  485	  // The clicked action button's id, or "" when the notification body was clicked.
  486	  action: string;
  487	  // The resolved target url (action url, or the payload's url), or null if none.
  488	  url: string | null;
  489	  // The payload's `data` object.
  490	  data: Record<string, unknown>;
  491	};
  492	
  493	// Notification-click delivery (managed by Floot — do not edit). A tap can arrive
  494	// when no page is alive: on mobile the "closed" PWA is killed, and the relaunch
  495	// starts at start_url, not the notification url. The service worker persists
  496	// every click to IndexedDB; the page drains it here on load / resume and routes
  497	// it through the same handlers, so clicks survive a cold start.
  498	const PENDING_CLICK_DB = "floot-push";
  499	const PENDING_CLICK_STORE = "clicks";
  500	const PENDING_CLICK_TTL_MS = 2 * 60 * 1000;
  501	
  502	type PendingClick = {
  503	  id: string;
  504	  ts: number;
  505	  action: string;
  506	  url: string | null;
  507	  data: Record<string, unknown>;
  508	};
  509	
  510	function openPushDb(): Promise<IDBDatabase | null> {
  511	  return new Promise((resolve) => {
  512	    try {
  513	      if (typeof indexedDB === "undefined") return resolve(null);
  514	      const req = indexedDB.open(PENDING_CLICK_DB, 1);
  515	      req.onupgradeneeded = () => {
  516	        try {
  517	          req.result.createObjectStore(PENDING_CLICK_STORE, { keyPath: "id" });
  518	        } catch {
  519	          /* store may already exist */
  520	        }
  521	      };
  522	      req.onsuccess = () => resolve(req.result);
  523	      req.onerror = () => resolve(null);
  524	    } catch {
  525	      resolve(null);
  526	    }
  527	  });
  528	}
  529	
  530	// Read AND clear all pending clicks in one transaction, so a click is delivered
  531	// exactly once even if several triggers (SW poke, visibilitychange, pageshow) or
  532	// tabs race to drain it — IndexedDB serializes readwrite transactions per store.
  533	function drainPendingClicks(): Promise<PendingClick[]> {
  534	  return openPushDb().then((db) => {
  535	    if (!db) return [];
  536	    return new Promise<PendingClick[]>((resolve) => {
  537	      let out: PendingClick[] = [];
  538	      try {
  539	        const tx = db.transaction(PENDING_CLICK_STORE, "readwrite");
  540	        const store = tx.objectStore(PENDING_CLICK_STORE);
  541	        const getAll = store.getAll();
  542	        getAll.onsuccess = () => {
  543	          out = (getAll.result as PendingClick[]) || [];
  544	          store.clear();
  545	        };
  546	        tx.oncomplete = () => resolve(out);
  547	        tx.onerror = () => resolve([]);
  548	        tx.onabort = () => resolve([]);
  549	      } catch {
  550	        resolve([]);
  551	      }
  552	    });
  553	  });
  554	}
  555	
  556	const clickHandlers = new Set<(event: NotificationClickEvent) => void>();
  557	
  558	// Native (FCM) tap delivery: the plugin retains the launching tap until a
  559	// listener consumes it, so an in-memory queue is enough for cold starts.
  560	const pendingNativeClicks: NotificationClickEvent[] = [];
  561	
  562	function handleNativeNotificationClick(event: {
  563	  actionId?: string;
  564	  notification?: { data?: Record<string, unknown> };
  565	}): void {
  566	  const data = event.notification?.data ?? {};
  567	  const click: NotificationClickEvent = {
  568	    action: !event.actionId || event.actionId === "tap" ? "" : event.actionId,
  569	    url: typeof data.url === "string" ? data.url : null,
  570	    data: parseFlootData(data),
  571	  };
  572	  if (clickHandlers.size > 0) {
  573	    dispatchClick(click);
  574	  } else {
  575	    pendingNativeClicks.push(click);
  576	  }
  577	  if (click.url) {
  578	    window.location.assign(click.url);
  579	  }
  580	}
  581	
  582	function dispatchClick(event: NotificationClickEvent): void {
  583	  clickHandlers.forEach((handler) => {
  584	    try {
  585	      handler(event);
  586	    } catch {
  587	      /* one throwing handler must not drop the others */
  588	    }
  589	  });
  590	}
  591	
  592	async function consumePendingClicks(): Promise<void> {
  593	  // Nothing registered yet (e.g. this fired at cold start before the app mounted
  594	  // its handler) — leave the clicks in the store; registering a handler drains them.
  595	  if (clickHandlers.size === 0) return;
  596	  const now = Date.now();
  597	  const entries = await drainPendingClicks();
  598	  for (const entry of entries) {
  599	    // Skip stale clicks so a resume long after the tap doesn't yank the user around.
  600	    if (typeof entry.ts === "number" && now - entry.ts > PENDING_CLICK_TTL_MS) {
  601	      continue;
  602	    }
  603	    dispatchClick({
  604	      action: entry.action || "",
  605	      url: entry.url ?? null,
  606	      data: (entry.data ?? {}) as Record<string, unknown>,
  607	    });
  608	  }
  609	}
  610	
  611	let clickConsumptionReady = false;
  612	function setupClickConsumption(): void {
  613	  if (clickConsumptionReady) return;
  614	  clickConsumptionReady = true;
  615	  const firebaseMessaging = getFirebaseMessaging();
  616	  if (firebaseMessaging) {
  617	    firebaseMessaging.addListener(
  618	      "notificationActionPerformed",
  619	      handleNativeNotificationClick,
  620	    );
  621	  }
  622	  const pushNotifications = getPushNotifications();
  623	  if (pushNotifications) {
  624	    pushNotifications.addListener(
  625	      "pushNotificationActionPerformed",
  626	      handleNativeNotificationClick,
  627	    );
  628	  }
  629	  if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
  630	    navigator.serviceWorker.addEventListener("message", (event: MessageEvent) => {
  631	      const data = event.data;
  632	      if (!data || data.type !== "floot-notificationclick") return;
  633	      // A poke from the current SW carries an id and has already persisted the
  634	      // click to IndexedDB — drain from there so the id keeps delivery exact.
  635	      // A poke from an OLDER SW (pre-persistence) has no id and wrote nothing to
  636	      // IndexedDB, so route its inline payload directly as a fallback.
  637	      if (typeof data.id === "string") {
  638	        void consumePendingClicks();
  639	      } else {
  640	        dispatchClick({
  641	          action: data.action ?? "",
  642	          url: data.url ?? null,
  643	          data: (data.data ?? {}) as Record<string, unknown>,
  644	        });
  645	      }
  646	    });
  647	  }
  648	  if (typeof document !== "undefined") {
  649	    document.addEventListener("visibilitychange", () => {
  650	      if (document.visibilityState === "visible") void consumePendingClicks();
  651	    });
  652	  }
  653	  if (typeof window !== "undefined") {
  654	    window.addEventListener("pageshow", () => void consumePendingClicks());
  655	  }
  656	}
  657	
  658	// Fires when the user clicks the notification (or an action button). Works
  659	// whether the app was already open (delivered live) or was closed and relaunched
  660	// by the tap (the click is replayed from IndexedDB once your handler is
  661	// registered), so routing survives a cold start. Route in-app here (e.g.
  662	// router.push); if you route here, omit url on the sent payload so the service
  663	// worker doesn't also navigate. Returns a cleanup function.
  664	export function onNotificationClick(
  665	  handler: (event: NotificationClickEvent) => void,
  666	): () => void {
  667	  setupClickConsumption();
  668	  clickHandlers.add(handler);
  669	  // Drain anything the SW persisted before this handler existed (cold start).
  670	  void consumePendingClicks();
  671	  while (pendingNativeClicks.length > 0) {
  672	    const pending = pendingNativeClicks.shift();
  673	    if (pending) {
  674	      dispatchClick(pending);
  675	    }
  676	  }
  677	  return () => {
  678	    clickHandlers.delete(handler);
  679	  };
  680	}
  681	
  682	export function listenToPush(): () => void {
  683	  // 1. A push arrived while the app is open.
  684	  const offMessage = onPushMessage((payload) => {
  685	    // ==== Add your in-app UI here (toast, badge, refresh, etc.) ====
  686	  });
  687	
  688	  // 2. The user clicked a notification while the app is open.
  689	  const offClick = onNotificationClick((event) => {
  690	    // ==== Add your click handling here (route, analytics, etc.) ====
  691	  });
  692	
  693	  return () => {
  694	    offMessage();
  695	    offClick();
  696	  };
  697	}
  698	
  699	async function resyncPush(): Promise<void> {
  700	  if (!isPushOptedIn()) return;
  701	  if (typeof Notification !== "undefined" && Notification.permission !== "granted") {
  702	    return;
  703	  }
  704	  try {
  705	    await enablePush();
  706	  } catch {
  707	    // A saved local opt-in can briefly outlive a session; retry on the next resume.
  708	  }
  709	}
  710	
  711	(
  712	  globalThis as unknown as {
  713	    onPushSubscriptionChange?: (
  714	      handler: (subscribed: boolean) => void,
  715	    ) => () => void;
  716	  }
  717	).onPushSubscriptionChange?.((subscribed) => {
  718	  if (!subscribed) void disablePush();
  719	});
  720	
  721	let pushResyncTimer: ReturnType<typeof setTimeout> | undefined;
  722	if (typeof document !== "undefined") {
  723	  document.addEventListener("visibilitychange", () => {
  724	    if (document.visibilityState !== "visible") return;
  725	    clearTimeout(pushResyncTimer);
  726	    pushResyncTimer = setTimeout(() => void resyncPush(), 2000);
  727	  });
  728	}
  729	
  730	void resyncPush();
  731