"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

type Locale = "zh-CN" | "zh-TW" | "en" | "es" | "pt-BR" | "fr" | "de" | "ja" | "ru" | "ko";
type Copy = { name: string; title: string; effective: string; updated: string; intro: string; sections: { title: string; body?: string; items?: string[] }[]; footer: string };

const SUPPORT_EMAIL = "support@newcoo.org";

const copies: Record<Locale, Copy> = {
  "zh-CN": { name:"简体中文", title:"极简密码生成器隐私政策", effective:"生效日期：2026年7月13日", updated:"最后更新：2026年7月14日", intro:"极简密码生成器重视用户密码和隐私。本扩展只在本地生成密码，不读取网页内容，不使用分析服务，也不会把密码或使用数据发送到任何服务器。", sections:[
    {title:"1. 处理的数据", body:"密码使用浏览器本地的 crypto.getRandomValues() 生成。除非你主动开启临时历史，生成结果只存在于当前扩展弹窗的内存中。必含字符、密码长度和字符选项只用于当前弹窗，不会长期保存或上传。"},
    {title:"2. 临时历史", body:"临时历史默认关闭，并且只有在你明确同意后才会启用。", items:["刷新或复制时，当前密码、生成时间和到期时间会暂存在本地浏览器会话中。","记录保留约 5 分钟，到期后会被清理。","浏览器会话结束、扩展停用、重载或更新时，会话数据也会清除。","你可以删除单条记录、清除全部记录，或关闭历史并立即清除。","临时历史不会同步到其他设备，也不会发送给开发者或第三方。"]},
    {title:"3. 剪贴板", body:"点击复制后，密码会写入操作系统剪贴板。本扩展不会读取或自动清空剪贴板。系统剪贴板及其历史由操作系统和用户设置管理。"},
    {title:"4. 权限用途", items:["storage：仅用于用户明确开启后的本地会话临时历史。","alarms：仅用于定期清理已到期的临时历史。","本扩展不申请网页访问、浏览记录、标签页内容、账号、同步或网络主机权限。"]},
    {title:"5. 数据共享与网络传输", body:"本扩展不包含网络请求，不出售、共享或传输密码及其他用户数据，也不使用广告、统计或第三方分析服务。"},
    {title:"6. 用户控制", body:"你可以不启用临时历史、删除记录、清除全部记录、关闭历史，或随时停用及卸载扩展。"},
    {title:"7. 政策变更", body:"如果未来功能或数据处理方式发生变化，本政策会同步更新，并在需要时重新请求用户同意。"}], footer:"适用于 Microsoft Edge 扩展“极简密码生成器”。" },
  "zh-TW": { name:"繁體中文", title:"極簡密碼生成器隱私政策", effective:"生效日期：2026年7月13日", updated:"最後更新：2026年7月14日", intro:"極簡密碼生成器重視使用者密碼與隱私。本擴充功能只在本機產生密碼，不讀取網頁內容、不使用分析服務，也不會把密碼或使用資料傳送到任何伺服器。", sections:[
    {title:"1. 處理的資料", body:"密碼使用瀏覽器本機的 crypto.getRandomValues() 產生。除非你主動開啟臨時歷史，產生結果只存在目前擴充功能彈窗的記憶體中。必含字元、密碼長度與字元選項只用於目前彈窗，不會長期保存或上傳。"},
    {title:"2. 臨時歷史", body:"臨時歷史預設關閉，只有在你明確同意後才會啟用。", items:["重新產生或複製時，目前密碼、產生時間與到期時間會暫存在本機瀏覽器工作階段。","記錄保留約 5 分鐘，到期後會被清理。","瀏覽器工作階段結束、擴充功能停用、重新載入或更新時，工作階段資料也會清除。","你可以刪除單筆記錄、清除全部記錄，或關閉歷史並立即清除。","臨時歷史不會同步到其他裝置，也不會傳送給開發者或第三方。"]},
    {title:"3. 剪貼簿", body:"點擊複製後，密碼會寫入作業系統剪貼簿。本擴充功能不會讀取或自動清空剪貼簿。系統剪貼簿及其歷史由作業系統與使用者設定管理。"},
    {title:"4. 權限用途", items:["storage：僅用於使用者明確開啟後的本機工作階段臨時歷史。","alarms：僅用於定期清理已到期的臨時歷史。","本擴充功能不申請網頁存取、瀏覽記錄、分頁內容、帳號、同步或網路主機權限。"]},
    {title:"5. 資料分享與網路傳輸", body:"本擴充功能不包含網路請求，不出售、分享或傳輸密碼及其他使用者資料，也不使用廣告、統計或第三方分析服務。"},
    {title:"6. 使用者控制", body:"你可以不啟用臨時歷史、刪除記錄、清除全部記錄、關閉歷史，或隨時停用及解除安裝擴充功能。"},
    {title:"7. 政策變更", body:"如果未來功能或資料處理方式改變，本政策會同步更新，並在需要時重新請求使用者同意。"}], footer:"適用於 Microsoft Edge 擴充功能「極簡密碼生成器」。" },
  en: { name:"English", title:"Minimal Password Generator Privacy Policy", effective:"Effective: July 13, 2026", updated:"Last updated: July 14, 2026", intro:"Minimal Password Generator respects your passwords and privacy. The extension generates passwords locally, does not read web pages, uses no analytics, and sends no passwords or usage data to any server.", sections:[
    {title:"1. Data processed", body:"Passwords are generated locally with the browser's crypto.getRandomValues(). Unless you enable Temporary History, results exist only in the popup's memory. Required characters, length, and character options are used only in the current popup and are not uploaded or stored long term."},
    {title:"2. Temporary History", body:"Temporary History is off by default and starts only after your explicit consent.", items:["On refresh or copy, the password, creation time, and expiry time are temporarily stored in the local browser session.","Records are kept for about 5 minutes and then removed.","Session data is also cleared when the browser session ends or the extension is disabled, reloaded, or updated.","You can delete one record, clear all records, or turn history off and clear it immediately.","Temporary History is not synced or sent to the developer or third parties."]},
    {title:"3. Clipboard", body:"Copying writes the password to your operating-system clipboard. The extension does not read or automatically clear it. Clipboard history is controlled by your operating system and settings."},
    {title:"4. Permissions", items:["storage: used only for consented, local-session Temporary History.","alarms: used only to remove expired history.","The extension requests no web-page, browsing-history, tab-content, account, sync, or network-host permissions."]},
    {title:"5. Sharing and network transfer", body:"The extension makes no network requests, does not sell, share, or transmit passwords or other user data, and uses no advertising, telemetry, or third-party analytics."},
    {title:"6. Your controls", body:"You may leave history disabled, delete records, clear all records, turn history off, or disable and uninstall the extension at any time."},
    {title:"7. Changes", body:"If features or data practices change, this policy will be updated and consent will be requested again when required."}], footer:"Applies to the Microsoft Edge extension “Minimal Password Generator”." },
  es: { name:"Español", title:"Política de privacidad de Generador de contraseñas minimalista", effective:"Vigente desde: 13 de julio de 2026", updated:"Última actualización: 13 de julio de 2026", intro:"La extensión genera contraseñas localmente, no lee páginas web, no usa análisis y no envía contraseñas ni datos de uso a ningún servidor.", sections:[{title:"1. Datos tratados",body:"Las contraseñas se generan localmente con crypto.getRandomValues(). Salvo que actives el Historial temporal, solo existen en la memoria de la ventana emergente. Los ajustes no se suben ni se guardan a largo plazo."},{title:"2. Historial temporal",body:"Está desactivado de forma predeterminada y solo se activa con tu consentimiento explícito.",items:["Al actualizar o copiar se guardan temporalmente la contraseña, la hora de creación y la caducidad en la sesión local.","Los registros se conservan unos 5 minutos.","Los datos se borran al terminar la sesión o al desactivar, recargar o actualizar la extensión.","Puedes borrar un registro, todos los registros o desactivar el historial.","No se sincroniza ni se envía a terceros."]},{title:"3. Portapapeles",body:"La extensión escribe la contraseña en el portapapeles, pero no lo lee ni lo borra automáticamente."},{title:"4. Permisos",items:["storage: historial temporal local autorizado.","alarms: eliminación de registros caducados.","No se solicitan permisos de páginas, historial, pestañas, cuenta, sincronización ni hosts de red."]},{title:"5. Transferencia de datos",body:"No hay solicitudes de red, publicidad, telemetría ni análisis de terceros; no se venden ni comparten datos."},{title:"6. Tus controles",body:"Puedes mantener el historial desactivado, borrar registros o desinstalar la extensión en cualquier momento."},{title:"7. Cambios",body:"La política se actualizará si cambian las funciones o el tratamiento de datos."}],footer:"Aplicable a la extensión de Microsoft Edge “Generador de contraseñas minimalista”." },
  "pt-BR": { name:"Português (Brasil)", title:"Política de Privacidade do Gerador de Senhas Minimalista", effective:"Vigência: 13 de julho de 2026", updated:"Última atualização: 13 de julho de 2026", intro:"A extensão gera senhas localmente, não lê páginas, não usa análise e não envia senhas ou dados de uso a servidores.", sections:[{title:"1. Dados processados",body:"As senhas são geradas localmente com crypto.getRandomValues(). Sem o Histórico temporário, ficam apenas na memória do pop-up. As configurações não são enviadas nem armazenadas a longo prazo."},{title:"2. Histórico temporário",body:"Fica desativado por padrão e exige consentimento explícito.",items:["Ao atualizar ou copiar, senha, horário e expiração ficam temporariamente na sessão local.","Os registros duram cerca de 5 minutos.","Os dados também são apagados ao encerrar a sessão ou desativar, recarregar ou atualizar a extensão.","Você pode excluir um registro, todos eles ou desativar o histórico.","Nada é sincronizado ou enviado a terceiros."]},{title:"3. Área de transferência",body:"A senha é gravada na área de transferência, que não é lida nem apagada automaticamente pela extensão."},{title:"4. Permissões",items:["storage: Histórico temporário local autorizado.","alarms: remoção de registros expirados.","Nenhuma permissão para páginas, histórico, conteúdo de abas, conta, sincronização ou hosts de rede."]},{title:"5. Transferência",body:"Não há solicitações de rede, anúncios, telemetria ou análise de terceiros; nenhum dado é vendido ou compartilhado."},{title:"6. Seus controles",body:"Você pode manter o histórico desligado, excluir registros ou desinstalar a extensão a qualquer momento."},{title:"7. Alterações",body:"Esta política será atualizada se as funções ou práticas de dados mudarem."}],footer:"Aplicável à extensão do Microsoft Edge “Gerador de Senhas Minimalista”." },
  fr: { name:"Français", title:"Politique de confidentialité du Générateur de mots de passe minimaliste", effective:"Date d’effet : 13 juillet 2026", updated:"Dernière mise à jour : 13 juillet 2026", intro:"L’extension génère les mots de passe localement, ne lit aucune page web, n’utilise aucun outil d’analyse et n’envoie aucune donnée à un serveur.", sections:[{title:"1. Données traitées",body:"Les mots de passe sont générés localement avec crypto.getRandomValues(). Sans l’Historique temporaire, ils restent uniquement en mémoire dans la fenêtre. Les réglages ne sont ni téléversés ni conservés à long terme."},{title:"2. Historique temporaire",body:"Il est désactivé par défaut et nécessite votre consentement explicite.",items:["Lors d’une actualisation ou copie, le mot de passe, l’heure et l’expiration sont stockés temporairement dans la session locale.","Les entrées sont conservées environ 5 minutes.","Elles sont aussi supprimées à la fin de la session ou si l’extension est désactivée, rechargée ou mise à jour.","Vous pouvez supprimer une entrée, tout effacer ou désactiver l’historique.","Aucune donnée n’est synchronisée ou transmise à un tiers."]},{title:"3. Presse-papiers",body:"Le mot de passe est écrit dans le presse-papiers, que l’extension ne lit ni n’efface automatiquement."},{title:"4. Autorisations",items:["storage : historique temporaire local consenti.","alarms : suppression des entrées expirées.","Aucun accès aux pages, à l’historique, aux onglets, au compte, à la synchronisation ou aux hôtes réseau."]},{title:"5. Transfert",body:"Aucune requête réseau, publicité, télémétrie ou analyse tierce ; aucune donnée n’est vendue ou partagée."},{title:"6. Vos contrôles",body:"Vous pouvez laisser l’historique désactivé, supprimer les entrées ou désinstaller l’extension à tout moment."},{title:"7. Modifications",body:"Cette politique sera mise à jour si les fonctions ou pratiques de données changent."}],footer:"S’applique à l’extension Microsoft Edge « Générateur de mots de passe minimaliste »." },
  de: { name:"Deutsch", title:"Datenschutzerklärung für Minimalistischer Passwortgenerator", effective:"Gültig ab: 13. Juli 2026", updated:"Zuletzt aktualisiert: 13. Juli 2026", intro:"Die Erweiterung erzeugt Passwörter lokal, liest keine Webseiten, nutzt keine Analysen und sendet keine Passwörter oder Nutzungsdaten an Server.", sections:[{title:"1. Verarbeitete Daten",body:"Passwörter werden lokal mit crypto.getRandomValues() erzeugt. Ohne Temporären Verlauf bleiben sie nur im Speicher des Pop-ups. Einstellungen werden weder hochgeladen noch langfristig gespeichert."},{title:"2. Temporärer Verlauf",body:"Er ist standardmäßig aus und wird nur mit ausdrücklicher Einwilligung aktiviert.",items:["Beim Aktualisieren oder Kopieren werden Passwort, Erstellungs- und Ablaufzeit kurz in der lokalen Sitzung gespeichert.","Einträge bleiben etwa 5 Minuten erhalten.","Sie werden auch beim Sitzungsende oder beim Deaktivieren, Neuladen oder Aktualisieren der Erweiterung gelöscht.","Einzelne oder alle Einträge können gelöscht und der Verlauf deaktiviert werden.","Es erfolgt keine Synchronisierung oder Weitergabe."]},{title:"3. Zwischenablage",body:"Das Passwort wird in die Zwischenablage geschrieben; die Erweiterung liest oder leert sie nicht automatisch."},{title:"4. Berechtigungen",items:["storage: eingewilligter lokaler Temporärer Verlauf.","alarms: Löschen abgelaufener Einträge.","Keine Berechtigungen für Webseiten, Verlauf, Tab-Inhalte, Konto, Synchronisierung oder Netzwerkhosts."]},{title:"5. Übertragung",body:"Keine Netzwerkanfragen, Werbung, Telemetrie oder Drittanbieteranalyse; Daten werden weder verkauft noch geteilt."},{title:"6. Ihre Kontrolle",body:"Sie können den Verlauf ausgeschaltet lassen, Einträge löschen oder die Erweiterung jederzeit deinstallieren."},{title:"7. Änderungen",body:"Diese Erklärung wird bei Änderungen an Funktionen oder Datenpraktiken aktualisiert."}],footer:"Gilt für die Microsoft-Edge-Erweiterung „Minimalistischer Passwortgenerator“." },
  ja: { name:"日本語", title:"ミニマルパスワード生成器 プライバシーポリシー", effective:"施行日：2026年7月13日", updated:"最終更新：2026年7月13日", intro:"本拡張機能は端末内でパスワードを生成し、ウェブページを読み取らず、解析サービスを使用せず、パスワードや利用データをサーバーへ送信しません。", sections:[{title:"1. 処理するデータ",body:"パスワードは crypto.getRandomValues() で端末内生成されます。一時履歴を有効にしない限り、結果はポップアップのメモリにのみ存在します。設定はアップロードも長期保存もされません。"},{title:"2. 一時履歴",body:"初期状態では無効で、明示的な同意後にのみ有効になります。",items:["更新またはコピー時に、パスワード、生成時刻、有効期限をブラウザーのローカルセッションへ一時保存します。","保存期間は約5分です。","セッション終了、拡張機能の無効化、再読み込み、更新時にも消去されます。","個別削除、全削除、履歴の無効化が可能です。","同期や第三者への送信は行いません。"]},{title:"3. クリップボード",body:"コピー時にOSのクリップボードへ書き込みますが、読み取りや自動消去は行いません。"},{title:"4. 権限",items:["storage：同意済みのローカル一時履歴にのみ使用。","alarms：期限切れ履歴の削除にのみ使用。","ページ、閲覧履歴、タブ内容、アカウント、同期、ネットワークホスト権限は要求しません。"]},{title:"5. データ転送",body:"ネットワーク要求、広告、テレメトリ、第三者解析はなく、データの販売や共有も行いません。"},{title:"6. 利用者の管理",body:"履歴を無効のままにする、記録を削除する、拡張機能を無効化・削除することができます。"},{title:"7. 変更",body:"機能またはデータ取扱いが変わる場合、本ポリシーを更新します。"}],footer:"Microsoft Edge 拡張機能「ミニマルパスワード生成器」に適用されます。" },
  ru: { name:"Русский", title:"Политика конфиденциальности Минималистичного генератора паролей", effective:"Дата вступления в силу: 13 июля 2026 г.", updated:"Последнее обновление: 13 июля 2026 г.", intro:"Расширение создаёт пароли локально, не читает веб-страницы, не использует аналитику и не отправляет пароли или данные об использовании на серверы.", sections:[{title:"1. Обрабатываемые данные",body:"Пароли создаются локально с помощью crypto.getRandomValues(). Без Временной истории они существуют только в памяти окна расширения. Настройки не загружаются и не хранятся длительно."},{title:"2. Временная история",body:"По умолчанию отключена и включается только после явного согласия.",items:["При обновлении или копировании пароль, время создания и срок действия временно сохраняются в локальном сеансе.","Записи хранятся около 5 минут.","Они также удаляются при завершении сеанса, отключении, перезагрузке или обновлении расширения.","Можно удалить одну или все записи либо отключить историю.","Данные не синхронизируются и не передаются третьим лицам."]},{title:"3. Буфер обмена",body:"Пароль записывается в буфер обмена ОС; расширение не читает и не очищает его автоматически."},{title:"4. Разрешения",items:["storage: согласованная локальная Временная история.","alarms: удаление просроченных записей.","Нет доступа к страницам, истории, вкладкам, аккаунту, синхронизации или сетевым узлам."]},{title:"5. Передача",body:"Нет сетевых запросов, рекламы, телеметрии или сторонней аналитики; данные не продаются и не передаются."},{title:"6. Ваш контроль",body:"Можно не включать историю, удалять записи или удалить расширение в любое время."},{title:"7. Изменения",body:"Политика будет обновлена при изменении функций или обработки данных."}],footer:"Применяется к расширению Microsoft Edge «Минималистичный генератор паролей»." },
  ko: { name:"한국어", title:"미니멀 비밀번호 생성기 개인정보 처리방침", effective:"시행일: 2026년 7월 13일", updated:"최종 업데이트: 2026년 7월 13일", intro:"이 확장 프로그램은 비밀번호를 기기에서 생성하며 웹페이지를 읽지 않고 분석 서비스를 사용하지 않으며 비밀번호나 사용 데이터를 서버로 보내지 않습니다.", sections:[{title:"1. 처리하는 데이터",body:"비밀번호는 crypto.getRandomValues()로 로컬에서 생성됩니다. 임시 기록을 켜지 않으면 결과는 팝업 메모리에만 존재합니다. 설정은 업로드되거나 장기간 저장되지 않습니다."},{title:"2. 임시 기록",body:"기본적으로 꺼져 있으며 명시적인 동의 후에만 켜집니다.",items:["새로 생성하거나 복사할 때 비밀번호, 생성 시각, 만료 시각을 브라우저 로컬 세션에 잠시 저장합니다.","기록은 약 5분 동안 유지됩니다.","세션 종료 또는 확장 프로그램 비활성화, 다시 로드, 업데이트 시에도 삭제됩니다.","개별 삭제, 전체 삭제 또는 기록 끄기가 가능합니다.","동기화하거나 제3자에게 전송하지 않습니다."]},{title:"3. 클립보드",body:"복사하면 OS 클립보드에 기록되지만 확장 프로그램은 이를 읽거나 자동으로 지우지 않습니다."},{title:"4. 권한",items:["storage: 동의한 로컬 임시 기록에만 사용.","alarms: 만료 기록 삭제에만 사용.","웹페이지, 방문 기록, 탭 내용, 계정, 동기화 또는 네트워크 호스트 권한을 요청하지 않습니다."]},{title:"5. 데이터 전송",body:"네트워크 요청, 광고, 원격 측정 또는 제3자 분석이 없으며 데이터를 판매하거나 공유하지 않습니다."},{title:"6. 사용자 제어",body:"기록을 끈 상태로 유지하거나 기록을 삭제하고 언제든 확장 프로그램을 비활성화 또는 제거할 수 있습니다."},{title:"7. 변경",body:"기능이나 데이터 처리 방식이 변경되면 본 방침도 업데이트됩니다."}],footer:"Microsoft Edge 확장 프로그램 ‘미니멀 비밀번호 생성기’에 적용됩니다." }
};

const updatedDates: Record<Locale, string> = {
  "zh-CN": "最后更新：2026年7月14日",
  "zh-TW": "最後更新：2026年7月14日",
  en: "Last updated: July 14, 2026",
  es: "Última actualización: 14 de julio de 2026",
  "pt-BR": "Última atualização: 14 de julho de 2026",
  fr: "Dernière mise à jour : 14 juillet 2026",
  de: "Zuletzt aktualisiert: 14. Juli 2026",
  ja: "最終更新：2026年7月14日",
  ru: "Последнее обновление: 14 июля 2026 г.",
  ko: "최종 업데이트: 2026년 7월 14일",
};

const contactCopies: Record<Locale, { title: string; body: string }> = {
  "zh-CN": { title: "8. 联系方式", body: "如对本隐私政策或扩展有疑问，请联系：" },
  "zh-TW": { title: "8. 聯絡方式", body: "如對本隱私政策或擴充功能有疑問，請聯絡：" },
  en: { title: "8. Contact", body: "For questions about this privacy policy or the extension, contact:" },
  es: { title: "8. Contacto", body: "Para consultas sobre esta política de privacidad o la extensión, contacta con:" },
  "pt-BR": { title: "8. Contato", body: "Para dúvidas sobre esta política de privacidade ou a extensão, entre em contato:" },
  fr: { title: "8. Contact", body: "Pour toute question sur cette politique de confidentialité ou l’extension, contactez :" },
  de: { title: "8. Kontakt", body: "Bei Fragen zu dieser Datenschutzerklärung oder zur Erweiterung kontaktieren Sie:" },
  ja: { title: "8. お問い合わせ", body: "本プライバシーポリシーまたは拡張機能に関するお問い合わせ先：" },
  ru: { title: "8. Контакты", body: "По вопросам об этой политике конфиденциальности или расширении обращайтесь:" },
  ko: { title: "8. 문의", body: "본 개인정보 처리방침 또는 확장 프로그램에 관한 문의:" },
};

const footerCopies: Record<Locale, string> = {
  "zh-CN": "适用于 Microsoft Edge 与 Google Chrome 浏览器扩展“极简密码生成器”。",
  "zh-TW": "適用於 Microsoft Edge 與 Google Chrome 瀏覽器擴充功能「極簡密碼生成器」。",
  en: "Applies to the Minimal Password Generator extension for Microsoft Edge and Google Chrome.",
  es: "Aplicable a la extensión Generador de contraseñas minimalista para Microsoft Edge y Google Chrome.",
  "pt-BR": "Aplicável à extensão Gerador de Senhas Minimalista para Microsoft Edge e Google Chrome.",
  fr: "S’applique à l’extension Générateur de mots de passe minimaliste pour Microsoft Edge et Google Chrome.",
  de: "Gilt für die Erweiterung „Minimalistischer Passwortgenerator“ für Microsoft Edge und Google Chrome.",
  ja: "Microsoft Edge および Google Chrome 向け拡張機能「ミニマルパスワード生成器」に適用されます。",
  ru: "Применяется к расширению «Минималистичный генератор паролей» для Microsoft Edge и Google Chrome.",
  ko: "Microsoft Edge 및 Google Chrome용 ‘미니멀 비밀번호 생성기’ 확장 프로그램에 적용됩니다.",
};

const supported = Object.keys(copies) as Locale[];

function resolveLocale(language: string): Locale {
  const normalized = language.replace("_", "-").toLowerCase();
  const exact = supported.find((locale) => locale.toLowerCase() === normalized);
  if (exact) return exact;
  if (/^zh-(tw|hk|mo|hant)(-|$)/.test(normalized) || normalized === "zh-hant") return "zh-TW";
  if (normalized === "zh" || normalized.startsWith("zh-")) return "zh-CN";
  if (normalized === "pt" || normalized.startsWith("pt-")) return "pt-BR";
  return supported.find((locale) => normalized.split("-")[0] === locale.toLowerCase().split("-")[0]) ?? "en";
}

function subscribeToLanguageChange(callback: () => void) {
  window.addEventListener("languagechange", callback);
  return () => window.removeEventListener("languagechange", callback);
}

function getBrowserLocale() {
  return resolveLocale(navigator.language);
}

function getServerLocale(): Locale {
  return "en";
}

export default function Home() {
  const browserLocale = useSyncExternalStore(subscribeToLanguageChange, getBrowserLocale, getServerLocale);
  const [selectedLocale, setSelectedLocale] = useState<Locale | null>(null);
  const locale = selectedLocale ?? browserLocale;
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  const copy = copies[locale];
  const contact = contactCopies[locale];
  return <main>
    <header className="hero">
      <div className="brand"><span className="mark">✱</span><span>Minimal Password Generator</span></div>
      <label className="language"><span className="sr-only">Language</span><select value={locale} onChange={(e) => setSelectedLocale(e.target.value as Locale)}>{supported.map((code) => <option key={code} value={code}>{copies[code].name}</option>)}</select></label>
      <h1>{copy.title}</h1>
      <div className="dates"><span>{copy.effective}</span><span>{updatedDates[locale]}</span></div>
      <p className="intro">{copy.intro}</p>
    </header>
    <article>{copy.sections.map((section) => <section key={section.title}><h2>{section.title}</h2>{section.body && <p>{section.body}</p>}{section.items && <ul>{section.items.map((item) => <li key={item}>{item}</li>)}</ul>}</section>)}<section><h2>{contact.title}</h2><p>{contact.body} <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a></p></section></article>
    <footer>{footerCopies[locale]}</footer>
  </main>;
}
