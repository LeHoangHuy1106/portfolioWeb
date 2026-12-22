'use strict';
// Language: Vietnamese (vi) or English (en). Loaded before config.js.
// Pick order: ?lang=vi|en in the URL > the visitor's own choice (localStorage) > the browser:
// Vietnamese if a browser language starts with "vi" or the clock is set to Vietnam's time zone, else English.
// No IP lookup and no outside requests.
// Text in config.js can be a plain string (same in both languages) or {en:"...", vi:"..."}.
;(()=>{
 const KEY='room.lang',OK=['en','vi']
 function guess(){
  try{const q=new URLSearchParams(location.search).get('lang');if(OK.includes(q))return q}catch{}
  try{const s=localStorage.getItem(KEY);if(OK.includes(s))return s}catch{}
  const langs=navigator.languages?.length?navigator.languages:[navigator.language||'']
  if(langs.some(l=>/^vi\b/i.test(l)))return 'vi'
  try{const tz=Intl.DateTimeFormat().resolvedOptions().timeZone;if(tz==='Asia/Ho_Chi_Minh'||tz==='Asia/Saigon')return 'vi'}catch{}
  return 'en'
 }
 window.LANG=guess()
 document.documentElement.lang=LANG
 // L(value): the current language's text from a config value ({en,vi} object, or anything else as is).
 window.L=v=>v&&typeof v==='object'&&!Array.isArray(v)&&('en'in v||'vi'in v)?(v[LANG]??v.en):v
 // T(key, ...args): an interface string from DICT; {0}, {1}… are filled with args.
 window.T=(k,...a)=>{const s=DICT[LANG]?.[k]??DICT.en[k]??k;return a.length?s.replace(/\{(\d)\}/g,(_,i)=>a[i]??''):s}
 // Genres are looked up by their English name; unknown ones stay as written.
 window.G=s=>LANG==='vi'&&DICT.vi['genre:'+s]||s
 const hooks=[]
 window.onLang=f=>hooks.push(f)
 window.setLang=l=>{
  if(!OK.includes(l)||l===LANG)return
  LANG=l;document.documentElement.lang=l
  try{localStorage.setItem(KEY,l)}catch{}
  // A ?lang= in the address would win on the next load: drop it so the choice sticks.
  try{const u=new URL(location.href);if(u.searchParams.has('lang')){u.searchParams.delete('lang');history.replaceState(history.state,'',u)}}catch{}
  hooks.forEach(f=>{try{f(l)}catch(e){console.error(e)}})
 }
 const DICT=window.DICT={
 en:{
  // index.html
  skipIntro:'Skip ▸',introAlt:'A brick house in the rain at night, a developer working by the lit window',
  roomControls:'Room controls',exploreRoom:'Explore room',toggleAudio:'Toggle audio',toggleFull:'Toggle full screen',
  language:'Language',switchLang:'Tiếng Việt',
  // room
  'pt:corkboard':'Cork board','pt:stretch':'Stretch','pt:arcade':'My Games','pt:codeScreen':'My Skill','pt:gameScreen':'My Games','pt:board':'About Me','pt:mail':'Contact','pt:radio':'Audio',
  'pt:cat':'Wake the cat','pt:painting':'Painting','pt:developer':'About Me','pt:cupCoffee':'Coffee','pt:lamp':'Desk lamp',
  newGameLabel:'New game: {0}',mute:'Mute',unmute:'Unmute',fullFail:'Full screen is unavailable in this browser.',
  zipFail:'Please extract the entire ZIP before opening index.html.',hi:'Hi! 👋',meow:'Meo~',
  // shared
  room:'Room',close:'Close',projects:'PROJECTS',
  soon:'COMING SOON',inDev:'IN DEVELOPMENT',gameInfo:'Game info',visitWeb:'Visit website',website:'Website',downloadCv:'Download CV',unmuteTrailer:'Unmute',promoLabel:'Featured games',skip:'Skip',concept:'CONCEPT',released:'RELEASED',isNew:'NEW',
  // desktops
  shutDown:'Shut down, back to the room',backToRoom:'Back to room',start:'Start',openWindows:'Open windows',audio:'Audio',
  mySkill:'MY SKILL',mySkills:'MY SKILLS',skillFolders:'Skill folders',myGames:'MY GAMES',games:'Games',
  isStarting:'{0} is starting',
  bootSkills:['Checking memory','Loading Game Engines','Mounting Web App','Mounting Backend','Waking up AI','Loading Art & Design','Loading Dev Tools','Starting desktop'],
  bootGames:['Checking memory','Reading game library','Loading covers','Loading screenshots','Starting desktop'],
  menuGame:['Game','View','Help'],menuFolder:['File','Edit','View','Help'],menuNote:['File','Edit','Format','View','Help'],
  screenshots:'Screenshots',screenshotN:'Screenshot {0}',prevShot:'Previous screenshot',nextShot:'Next screenshot',closeShot:'Close screenshot',
  play:'▶ Play',minimize:'Minimize',maximize:'Maximize',
  address:'Address',skillPath:'C:\\My Skill\\',items1:'{0} item',itemsN:'{0} items',clickOpen:'Click to open',
  usedIn:'Used in:',notepad:'Notepad',lnCol:'Ln 1, Col 1',
  // about
  aboutMe:'About me',experience:'Experience',education:'Education',aboutSections:'About sections',
  hiIm:'Hi, I’m {0}!',summaryH:'Professional summary',strengthsH:'Core strengths',goalsH:'Career goals',email:'Email',phone:'Phone',born:'Born',portraitAlt:'Pixel portrait of {0} in the Saigon rain',contactMe:'✉ Contact Me',
  // contact
  contact:'CONTACT',letsMake:'Let’s make a game!',comingSoon:'Coming soon',copy:'Copy',copied:'Copied!',copyX:'Copy {0}',
  // audio
  audioTitle:'AUDIO',playlist:'Playlist',volume:'Volume',seek:'Seek',previous:'Previous',next:'Next',emptyPlaylist:'Empty playlist',
  muteMusic:'Mute music',unmuteMusic:'Unmute music',playBtn:'▶ Play',pauseBtn:'Ⅱ Pause',playFail:'Unable to play this file. Check the path in config.js.',
  // new game popup
  spotlight:'NEW GAME SPOTLIGHT',expected:'Expected release:',tba:'TBA',playDemo:'Play Demo',demoSoon:'soon',demoHint:'The demo is coming soon. Stay tuned!',
  playTrailer:'Play trailer',watchTrailer:'Watch trailer',playV:'Play',pauseV:'Pause',muteV:'Mute',unmuteV:'Unmute',trailerVol:'Trailer volume',
  fullScreen:'Full screen',officialTrailer:'▶ Official trailer',
  aboutGame:'About the game',playNow:'Play Now',getPlay:'Google Play',getAppStore:'App Store',getApk:'Download Beta APK',genreH:'Genre',yearH:'Year',platformH:'Platform',engineH:'Engine',features:'Key features',trailer:'Trailer',platform:'Status',releasedOn:'Released'
 },
 vi:{
  skipIntro:'Bỏ qua ▸',introAlt:'Ngôi nhà gạch trong đêm mưa, một lập trình viên ngồi làm việc bên khung cửa sáng đèn',
  roomControls:'Điều khiển phòng',exploreRoom:'Khám phá căn phòng',toggleAudio:'Bật/tắt âm thanh',toggleFull:'Bật/tắt toàn màn hình',
  language:'Ngôn ngữ',switchLang:'English',
  'pt:corkboard':'Bảng ghim','pt:stretch':'Vươn vai','pt:arcade':'Game của tôi','pt:codeScreen':'Kỹ năng','pt:gameScreen':'Game của tôi','pt:board':'Về tôi','pt:mail':'Liên hệ','pt:radio':'Âm nhạc',
  'pt:cat':'Đánh thức mèo','pt:painting':'Bức tranh','pt:developer':'Về tôi','pt:cupCoffee':'Cà phê','pt:lamp':'Đèn bàn',
  newGameLabel:'Game mới: {0}',mute:'Tắt tiếng',unmute:'Bật tiếng',fullFail:'Trình duyệt này không hỗ trợ toàn màn hình.',
  zipFail:'Hãy giải nén toàn bộ file ZIP trước khi mở index.html.',hi:'Chào! 👋',meow:'Meo~',
  room:'Phòng',close:'Đóng',projects:'DỰ ÁN',
  soon:'SẮP RA MẮT',inDev:'ĐANG PHÁT TRIỂN',gameInfo:'Thông tin game',visitWeb:'Truy cập web',website:'Website',downloadCv:'Tải CV',unmuteTrailer:'Bật tiếng',promoLabel:'Game nổi bật',skip:'Bỏ qua',concept:'Ý TƯỞNG',released:'ĐÃ PHÁT HÀNH',isNew:'MỚI',
  shutDown:'Tắt máy, quay về phòng',backToRoom:'Về phòng',start:'Start',openWindows:'Cửa sổ đang mở',audio:'Âm nhạc',
  mySkill:'KỸ NĂNG',mySkills:'KỸ NĂNG',skillFolders:'Thư mục kỹ năng',myGames:'GAME CỦA TÔI',games:'Game',
  isStarting:'Đang khởi động {0}',
  bootSkills:['Kiểm tra bộ nhớ','Nạp Game Engine','Gắn Web App','Gắn Backend','Đánh thức AI','Nạp Art & Design','Nạp Dev Tools','Khởi động màn hình'],
  bootGames:['Kiểm tra bộ nhớ','Đọc thư viện game','Nạp ảnh bìa','Nạp ảnh chụp màn hình','Khởi động màn hình'],
  menuGame:['Game','Xem','Trợ giúp'],menuFolder:['Tệp','Sửa','Xem','Trợ giúp'],menuNote:['Tệp','Sửa','Định dạng','Xem','Trợ giúp'],
  screenshots:'Ảnh trong game',screenshotN:'Ảnh {0}',prevShot:'Ảnh trước',nextShot:'Ảnh sau',closeShot:'Đóng ảnh',
  play:'▶ Chơi',minimize:'Thu nhỏ',maximize:'Phóng to',
  address:'Địa chỉ',skillPath:'C:\\Kỹ năng\\',items1:'{0} mục',itemsN:'{0} mục',clickOpen:'Bấm để mở',
  usedIn:'Dùng trong:',notepad:'Notepad',lnCol:'Dòng 1, Cột 1',
  aboutMe:'Về tôi',experience:'Kinh nghiệm',education:'Học vấn',aboutSections:'Các mục giới thiệu',
  hiIm:'Chào, mình là {0}!',summaryH:'Tóm tắt',strengthsH:'Thế mạnh',goalsH:'Định hướng phát triển',email:'Email',phone:'Điện thoại',born:'Năm sinh',portraitAlt:'Chân dung pixel của {0} dưới mưa Sài Gòn',contactMe:'✉ Liên hệ',
  contact:'LIÊN HỆ',letsMake:'Cùng làm game nhé!',comingSoon:'Sắp có',copy:'Sao chép',copied:'Đã chép!',copyX:'Sao chép {0}',
  audioTitle:'ÂM NHẠC',playlist:'Danh sách phát',volume:'Âm lượng',seek:'Tua',previous:'Bài trước',next:'Bài sau',emptyPlaylist:'Chưa có bài nào',
  muteMusic:'Tắt nhạc',unmuteMusic:'Bật nhạc',playBtn:'▶ Phát',pauseBtn:'Ⅱ Dừng',playFail:'Không phát được file này. Kiểm tra lại đường dẫn trong config.js.',
  spotlight:'GIỚI THIỆU GAME MỚI',expected:'Dự kiến phát hành:',tba:'Chưa công bố',playDemo:'Chơi thử',demoSoon:'sắp có',demoHint:'Bản demo sắp ra mắt. Chờ nhé!',
  playTrailer:'Phát trailer',watchTrailer:'Xem trailer',playV:'Phát',pauseV:'Dừng',muteV:'Tắt tiếng',unmuteV:'Bật tiếng',trailerVol:'Âm lượng trailer',
  fullScreen:'Toàn màn hình',officialTrailer:'▶ Trailer chính thức',
  aboutGame:'Giới thiệu',playNow:'Chơi ngay',getPlay:'Tải trên Google Play',getAppStore:'Tải trên App Store',getApk:'Tải APK bản Beta',genreH:'Thể loại',yearH:'Năm thực hiện',platformH:'Nền tảng',engineH:'Engine',features:'Tính năng',trailer:'Trailer',platform:'Trạng thái',releasedOn:'Đã phát hành',
  'genre:Match-3 Adventure':'Phiêu lưu Match-3','genre:3D Racing':'Đua xe 3D','genre:Puzzle':'Giải đố','genre:Adventure':'Phiêu lưu',
  'genre:Simulation':'Mô phỏng','genre:Web mini-game series':'Chuỗi mini-game web','genre:Flight Action':'Hành động bay',
  'genre:Business Simulation':'Mô phỏng kinh doanh'
 }}
})()
