/**
 * 《光隙之間｜IN THE APERTURE》當代空間光影特展
 * 全域靜態策展資料（支援 file:// 與靜態主機免建置載入）
 */
(function () {
  "use strict";

  const artworks = [
    {
      id: "corridor",
      code: "01",
      title: "斜光縫隙 III",
      subtitle: "Oblique Aperture III",
      artist: "林致遠",
      year: "2026",
      zone: "A",
      zoneLabel: "A 區｜建築光廊",
      medium: "清水模、洞石牆面、自然斜射光",
      dimensions: "14 × 4.2 × 6.8 m",
      durationMin: 18,
      image: "assets/images/artwork-01-corridor.jpg",
      summary: "以 18 公分寬的垂直建築切口捕捉四季太陽傾角，讓時間在石壁上緩慢移動成一道琥珀色的尺規。",
      curatorialNote:
        "藝術家將原本用於結構通風的窄縫轉化為光學儀器。隨著地球自轉，光刃從午前俐落的垂直線逐漸傾倒為午後溫潤的斜矩形，觀者走進長廊時，身體本身便成為光與影之間的臨時標記。",
      lightTip: "最佳拍攝時段為 15:30—16:30，光帶會完整切過中央洞石長壁並落於地坪轉角。",
      audioGuideSteps: [
        {
          time: "00:00",
          title: "建築開窗的尺度",
          text: "請先停在長廊入口三公尺處，觀察光帶如何與清水模模板接縫平行對齊。這並非人工投射，而是依台北冬至與夏至太陽軌跡計算出的 18 公分狹縫。",
        },
        {
          time: "00:25",
          title: "材質的吸光與漫射",
          text: "左側的洞石表面保留了細微孔洞，能柔化高角度直射光；右側的平滑石膏牆則將反射光拉長，形成冷暖交替的色階過渡。",
        },
        {
          time: "00:52",
          title: "聽見安靜的節奏",
          text: "每分鐘光緣移動約 2.4 公分。當你放慢呼吸、沿著光影邊緣前行，空間不再是靜止的容器，而是一座無聲運轉的日晷。",
        },
      ],
    },
    {
      id: "prism",
      code: "02",
      title: "浮游色散",
      subtitle: "Suspended Dispersion",
      artist: "佐藤 陽菜（Haruna Sato）",
      year: "2026",
      zone: "B",
      zoneLabel: "B 區｜折射水鏡",
      medium: "光學水晶稜鏡、微張力鋼索、天光",
      dimensions: "6.5 × 5.4 × 5.2 m",
      durationMin: 15,
      image: "assets/images/artwork-02-prism.jpg",
      summary: "三十六枚手工研磨的光學稜鏡懸吊於白灰泥展間，將日常白光拆解為極為克制的青藍與暖金焦散。",
      curatorialNote:
        "不同於強烈的彩虹光效，藝術家刻意挑選低色散角度與微霧處理的切面，讓光斑如水痕般安靜貼附在牆面上。隨著空調微風與觀者腳步的細微震動，整面牆緩慢產生如呼吸般的偏移。",
      lightTip: "建議於 10:00—11:30 晨光場觀看，空氣潔淨且折射光斑邊緣最為銳利清透。",
      audioGuideSteps: [
        {
          time: "00:00",
          title: "非線性的懸吊系統",
          text: "每一枚稜鏡皆由 0.4 毫米的霧面鋼索獨立懸掛，彼此相隔不同高度，使穿過天窗的光線能被分層攔截與二次折射。",
        },
        {
          time: "00:22",
          title: "克制的色彩光譜",
          text: "靠近牆角處可看見青藍與琥珀並置的雙重焦散。藝術家希望觀者重新察覺「白光」其實是由無數微小的溫度所組成。",
        },
        {
          time: "00:48",
          title: "與移動的身體共振",
          text: "試著緩慢繞行裝置半圈，你會發現同一組稜鏡在不同視角下，時而透明如空氣，時而化作牆上一抹流動的顏料。",
        },
      ],
    },
    {
      id: "water",
      code: "03",
      title: "靜波天井",
      subtitle: "Rippling Reflection Well",
      artist: "陳宥廷",
      year: "2026",
      zone: "B",
      zoneLabel: "B 區｜折射水鏡",
      medium: "玄武岩水盤、低頻共振水波、白灰泥天花",
      dimensions: "9.0 × 9.0 × 4.6 m",
      durationMin: 20,
      image: "assets/images/artwork-03-water.jpg",
      summary: "深度僅三公分的黑石水鏡池，透過每隔十二秒一次的微風脈衝，將整座天花的石質表面化作緩慢流動的光海。",
      curatorialNote:
        "當代生活習慣低頭觀看螢幕，這件作品則邀請觀者抬頭仰望反射後的真實光影。水面在完全靜止時是一面精準的鏡子；在微震瞬間，天井則湧現出如海洋深處般的金色網紋。",
      lightTip: "請沿著玄武岩邊緣坐下靜候約 15 秒，即可體驗從「鏡面靜止」轉入「波紋擴散」的完整循環。",
      audioGuideSteps: [
        {
          time: "00:00",
          title: "淺池的視覺錯覺",
          text: "這座水池僅有三公分深，但底部鋪設的霧面玄武岩吸收了雜光，讓水面在俯瞰時彷彿深不見底。",
        },
        {
          time: "00:26",
          title: "光影的倒置敘事",
          text: "請將視線緩緩移向白灰泥天花板。原本屬於地面的水波，經由天井斜光反射後，在頭頂形成柔軟的金色波紋。",
        },
        {
          time: "00:54",
          title: "十二秒的靜觀週期",
          text: "隱藏於石壁內的低頻氣泵每十二秒釋放一次輕微氣流，模擬海灣午後的微風，也為展廳帶來穩定的節拍。",
        },
      ],
    },
    {
      id: "pendulum",
      code: "04",
      title: "衡光擺動",
      subtitle: "Equilibrium Light Pendulum",
      artist: "張懷恩",
      year: "2026",
      zone: "C",
      zoneLabel: "C 區｜聲光裝置",
      medium: "拉絲黃銅、精密線性光束、環境微聲響",
      dimensions: "7.8 × 7.8 × 8.5 m",
      durationMin: 16,
      image: "assets/images/artwork-04-pendulum.jpg",
      summary: "懸吊於挑高廳堂的黃銅動力雕塑，以近乎無聲的等速擺盪，在石材地面編織出持續重組的幾何光柵。",
      curatorialNote:
        "作品靈感源自早期天文台的傅科擺與日晷刻度。每一次擺動都伴隨極低分貝的銅管泛音，當光柵在地面交會的瞬間，陰影與實光形成短暫的視覺共振，將物理重力翻譯為可感知的幾何秩序。",
      lightTip: "18:30 夜間限定場將降低外窗光線，黃銅光柵的對比度與幾何層次會達到最高張力。",
      audioGuideSteps: [
        {
          time: "00:00",
          title: "重力的視覺化",
          text: "這組拉絲黃銅擺錘全長 5.2 公尺，依靠頂部磁力微推維持恆定擺幅，不疾不徐地劃過展廳中軸。",
        },
        {
          time: "00:24",
          title: "雙層陰影的交錯",
          text: "留意腳下淺色石材地板上的線條，第一層為俐落的銳利主影，第二層則是黃銅反射出的暖色邊光。",
        },
        {
          time: "00:50",
          title: "微聲響的空間定位",
          text: "當擺錘通過最低點時，空間內會響起細微的金屬泛音，引導觀者在暗光之中依然能用耳朵辨識光的位置。",
        },
      ],
    },
    {
      id: "paper",
      code: "05",
      title: "摺光紙亭",
      subtitle: "Folded Light Pavilion",
      artist: "周詩涵 × 埔里造紙工坊",
      year: "2026",
      zone: "D",
      zoneLabel: "D 區｜紙影劇場",
      medium: "手工構樹和紙、竹構骨架、漫射暖光",
      dimensions: "5.2 × 4.0 × 3.8 m",
      durationMin: 14,
      image: "assets/images/artwork-05-paper.jpg",
      summary: "以台灣手工構樹纖維和紙摺疊築成的透光建築量體，讓堅硬的幾何折線與極柔的溫潤漫光共存於一室。",
      curatorialNote:
        "和紙纖維具有天然的散射特性，能將點狀光源抹平為如雲霧般的溫度。觀者可步入紙亭內部，透過不同厚度的疊紙層次，感受外部光線被層層過濾後的寧靜微氣候。",
      lightTip: "建議近距離觀察紙張纖維的透光紋理，夕陽時分紙壁會呈現如蜂蜜般的暖黃漸層。",
      audioGuideSteps: [
        {
          time: "00:00",
          title: "來自山林的透光薄膜",
          text: "作品使用的和紙皆由埔里職人手工抄製，保留較長的自然構樹纖維，在逆光下能看見宛如素描筆觸的層次。",
        },
        {
          time: "00:25",
          title: "無膠水的摺疊構造",
          text: "整座紙亭僅透過竹榫與紙張本身的折痕相互支撐，讓光線可以毫無阻礙地穿透所有接縫。",
        },
        {
          time: "00:50",
          title: "內與外的光溫差",
          text: "當你走出紙亭回望，展廳的石牆顯得清冷理性，而紙亭內部則像一盞安靜懸置的建築燈籠。",
        },
      ],
    },
    {
      id: "courtyard",
      code: "06",
      title: "圓洞暮光",
      subtitle: "Oculus at Dusk",
      artist: "黃奕澄",
      year: "2026",
      zone: "S",
      zoneLabel: "S 區｜光影中庭",
      medium: "圓形天光開孔、石灰岩中庭、石凳",
      dimensions: "11.5 × 11.5 × 9.2 m",
      durationMin: 15,
      image: "assets/images/artwork-06-courtyard.jpg",
      summary: "觀展終點是一座直徑 3.4 公尺的露天圓洞中庭，未加任何玻璃阻隔，讓天空的陰晴雲影成為最後一件展品。",
      curatorialNote:
        "作為整個展覽的尾聲，空間卸除了所有人造光學元件，僅留下一道開向天空的圓與一張石灰岩長凳。不論你造訪當日是晴朗正午或微雨黃昏，這座中庭永遠展出著獨一無二的光影版本。",
      lightTip: "16:00—17:30 暮光時分，圓形光柱會精準偏移並斜倚在石凳邊緣，是許多觀者最喜愛的駐足時刻。",
      audioGuideSteps: [
        {
          time: "00:00",
          title: "沒有玻璃的框景",
          text: "仰頭望向圓形天光口（Oculus），它沒有安裝任何玻璃。微風、雨氣與飛過的雲影都會直接成為中庭的一部分。",
        },
        {
          time: "00:26",
          title: "暮光時刻的斜射圓盤",
          text: "下午四點過後，圓形光斑會拉長成優雅的橢圓，沿著石凳邊緣緩慢爬上右側石灰岩牆面。",
        },
        {
          time: "00:52",
          title: "將光帶回日常",
          text: "離開美術館後，邀請你在回家的路上重新留意建築騎樓、窗櫺與樹影之間的光隙——展覽其實並未結束。",
        },
      ],
    },
  ];

  const zones = [
    {
      id: "A",
      name: "A 區｜建築光廊",
      englishName: "Architectural Aperture Gallery",
      floorArea: "1F 西側長廊・142 m²",
      bestTime: "15:30—16:30 斜光場",
      crowdLevel: "low",
      crowdLabel: "舒適充裕",
      description:
        "特展動線的起點，以窄幅垂直開窗與清水模長廊將自然光化為幾何刃線，協助觀者從喧囂街道逐步適應細膩的光影尺度。",
      highlights: ["18cm 精密日晷開窗", "洞石漫射質感牆", "適合靜態建築攝影"],
      artworkIds: ["corridor"],
    },
    {
      id: "B",
      name: "B 區｜折射水鏡",
      englishName: "Refraction & Water Court",
      floorArea: "1F 中央廳・268 m²",
      bestTime: "10:00—11:30 晨光場",
      crowdLevel: "medium",
      crowdLabel: "適中推薦",
      description:
        "展覽核心雙件式空間，結合懸吊光學水晶稜鏡與玄武岩微波水鏡，讓觀者在光線的折射與倒置反射之間重新校準空間感知。",
      highlights: ["36 枚懸吊光學稜鏡", "12 秒微風水波循環", "設有沿牆石質休憩席"],
      artworkIds: ["prism", "water"],
    },
    {
      id: "C",
      name: "C 區｜聲光裝置",
      englishName: "Acoustic Kinetic Hall",
      floorArea: "1F 東翼挑高廳・195 m²",
      bestTime: "18:30—20:00 夜間場",
      crowdLevel: "low",
      crowdLabel: "舒適充裕",
      description:
        "挑高 8.5 公尺的暗調展廳，專為大型動力光影雕塑與低頻微聲響打造，讓重力、時間與幾何陰影在地面交織出靜謐的韻律。",
      highlights: ["5.2m 拉絲黃銅光擺", "空間低頻泛音設計", "夜間場對比張力最強"],
      artworkIds: ["pendulum"],
    },
    {
      id: "D",
      name: "D 區｜紙影劇場",
      englishName: "Washi Shadow Pavilion",
      floorArea: "2F 迴廊南室・118 m²",
      bestTime: "14:00—16:00 午後場",
      crowdLevel: "low",
      crowdLabel: "安靜沈浸",
      description:
        "以台灣手工構樹和紙構築的溫潤擴散光空間，刻意降低空間亮度對比，讓觀者感受東方建築中「陰翳」與柔和漫光的質地。",
      highlights: ["埔里手工構樹和紙", "無膠竹榫摺疊結構", "可步入量體內部體驗"],
      artworkIds: ["paper"],
    },
    {
      id: "S",
      name: "S 區｜光影中庭與服務",
      englishName: "Oculus Courtyard & Lobby",
      floorArea: "1F 露天中庭・160 m²",
      bestTime: "16:00—17:30 暮光場",
      crowdLevel: "medium",
      crowdLabel: "開放流通",
      description:
        "連接入口大廳與展覽終點的露天圓洞中庭，配備語音導覽借還處、特展圖錄閱讀桌與無障礙電梯，讓天氣與雲影成為最後一件作品。",
      highlights: ["3.4m 露天圓洞天窗", "導覽機借還與寄物櫃", "特展圖錄與休憩石凳"],
      artworkIds: ["courtyard"],
    },
  ];

  const events = [
    {
      id: "talk-1",
      category: "talks",
      dateOffset: 2,
      slotTime: "15:30",
      title: "開幕策展對談：把陽光視為第一種建築材料",
      speaker: "總策展人 賴明澈 × 建築師 林致遠",
      location: "S 區｜光影中庭講堂",
      quota: 40,
      description: "從台灣亞熱帶日照傾角出發，分享如何透過最小限度的開窗與壁面曲率，在都市美術館裡重新創造安靜的光環境。",
    },
    {
      id: "talk-2",
      category: "talks",
      dateOffset: 5,
      slotTime: "13:00",
      title: "材料與光的對話：和紙纖維的光學漫射研究",
      speaker: "藝術家 周詩涵 × 埔里紙藝匠師 許文德",
      location: "D 區｜紙影劇場",
      quota: 28,
      description: "實物展示五種不同克重與漿料比例的構樹和紙，現場以平行光源示範纖維走向如何改變陰影的軟硬度。",
    },
    {
      id: "talk-3",
      category: "talks",
      dateOffset: 9,
      slotTime: "15:30",
      title: "視覺之外：聲光動力裝置中的重力與時間節拍",
      speaker: "跨領域創作者 張懷恩",
      location: "C 區｜聲光裝置廳",
      quota: 32,
      description: "解密《衡光擺動》的精密配重與微聲響調律過程，並開放觀者於近距離感受不同擺幅產生的幾何陰影。",
    },
    {
      id: "ws-1",
      category: "workshops",
      dateOffset: 3,
      slotTime: "10:00",
      title: "微型光隙模型工坊：打造你的日晷紙盒",
      speaker: "建築教育團隊 浮光計畫",
      location: "2F 光學實驗室",
      quota: 16,
      description: "使用無酸卡紙與硫酸紙，親手切割 1:50 微型展間模型，並於模擬日光燈台測試清晨至黃昏的牆面光影變化。",
    },
    {
      id: "ws-2",
      category: "workshops",
      dateOffset: 6,
      slotTime: "13:00",
      title: "手工摺光燈罩工作坊（含埔里和紙材料包）",
      speaker: "紙藝設計師 許品蓁",
      location: "D 區｜紙影劇場",
      quota: 18,
      description: "學習無膠水幾何摺紙結構，完成一座可帶回家使用的溫潤桌面漫光燈罩。",
    },
    {
      id: "night-1",
      category: "night",
      dateOffset: 4,
      slotTime: "18:30",
      title: "夜間限定｜靜波天井低頻聆聽場",
      speaker: "聲音藝術家 吳若寧（現場演出）",
      location: "B 區｜折射水鏡",
      quota: 24,
      description: "閉館後僅保留極弱地面導引光，伴隨大提琴與合成器泛音共振，讓水鏡波紋與現場音頻同步起伏。",
    },
    {
      id: "night-2",
      category: "night",
      dateOffset: 8,
      slotTime: "18:30",
      title: "夜間限定｜策展人私房手電筒導覽",
      speaker: "總策展人 賴明澈",
      location: "A—S 區全館動線",
      quota: 15,
      description: "在沒有日光的靜謐夜館中，透過可調色溫的手持聚光燈逐一喚醒作品細節，探索與白晝截然不同的陰影層次。",
    },
  ];

  const ticketTypes = [
    {
      id: "regular",
      name: "一般全票",
      price: 320,
      note: "適用一般成人觀展，含實體紀念票卡一張",
    },
    {
      id: "student",
      name: "學生／優惠票",
      price: 220,
      note: "憑有效學生證、65 歲以上長者或身心障礙陪同證件",
    },
    {
      id: "audio",
      name: "語音導覽套票",
      price: 450,
      note: "含全票一張與館內高音質骨傳導光影導覽機租借",
    },
  ];

  const timeSlots = [
    {
      id: "10:00",
      label: "10:00 — 11:30",
      tag: "晨光場",
      baseCapacity: 18,
      moodDesc: "色溫清透 5200K，最推薦 B 區水晶稜鏡折射。",
    },
    {
      id: "13:00",
      label: "13:00 — 14:30",
      tag: "頂光場",
      baseCapacity: 24,
      moodDesc: "垂直高對比 5800K，天窗光井邊界最為俐落。",
    },
    {
      id: "15:30",
      label: "15:30 — 17:00",
      tag: "斜光場",
      baseCapacity: 20,
      moodDesc: "暖琥珀斜光 3600K，A 區長廊與中庭黃金時刻。",
    },
    {
      id: "18:30",
      label: "18:30 — 20:00",
      tag: "夜間場",
      baseCapacity: 15,
      moodDesc: "微光靜謐 2900K，C 區黃銅光擺張力最強。",
    },
  ];

  const transitTabs = [
    {
      id: "mrt",
      label: "捷運",
      title: "台北捷運｜忠孝新生站／松江南京站",
      items: [
        "搭乘板南線／中和新蘆線至「忠孝新生站」4 號出口，沿新生南路步行約 6 分鐘即可抵達。",
        "搭乘松山新店線至「松江南京站」5 號出口，轉乘步行約 8 分鐘。",
        "館區無障礙電梯設於北側圓洞中庭入口，推嬰兒車或輪椅觀展可優先通行。",
      ],
    },
    {
      id: "bus",
      label: "公車",
      title: "市區公車｜當代藝術廊站",
      items: [
        "可搭乘 214、222、254、280、643、668、松江新生幹線至「光華商場／當代藝術廊」站下車，步行 3 分鐘。",
        "週五、週六夜間限定場散場時間 20:00 前後，幹線公車末班間隔約 12–15 分鐘。",
      ],
    },
    {
      id: "parking",
      label: "停車與單車",
      title: "地下停車場與 YouBike 站點",
      items: [
        "館內 B2 設有 48 格汽車位與 6 格電動車充電位，憑當日預約票券可折抵 2 小時停車費。",
        "正門西側 80 公尺處設有 YouBike 2.0 站點（共 32 柱），建議假日優先搭乘大眾運輸。",
        "大型行李與後背包可免費寄放於 S 區服務台恆溫寄物櫃。",
      ],
    },
  ];

  const faqs = [
    {
      q: "預約完成後可以修改日期、人數或取消嗎？",
      a: "可以。點擊右上角「我的護照」抽屜，切換至「我的預約票券」即可直接調整各票種張數、更新備註或取消預約；系統會即時重新計算總金額並釋出該時段剩餘名額，所有變動也會保存在您的瀏覽器中。",
    },
    {
      q: "展區內可以拍照或錄影嗎？有什麼注意事項？",
      a: "全館開放非商業靜態攝影，但請勿使用閃光燈、補光燈與三腳架，以免干擾其他觀者適應暗光與影響水鏡裝置的靜觀體驗。",
    },
    {
      q: "哪一個時段最適合首次觀展？建議預留多少時間？",
      a: "完整參觀六件作品與露天中庭約需 75 至 95 分鐘。若偏好俐落的斜射光影與建築層次，最推薦 15:30「斜光場」；若喜歡安靜低對比的沉浸氛圍，則推薦 18:30「夜間場」。",
    },
    {
      q: "沒有實體手機載具怎麼辦？預約資料會不見嗎？",
      a: "預約成功後系統會產生專屬電子票券，支援一鍵複製票號與下載文字憑證；即使重新整理瀏覽器頁面，您的預約紀錄、收藏作品與個人觀展筆記仍會完整保留於本機瀏覽器。",
    },
    {
      q: "每週一是否開放參觀？國定假日如何調整？",
      a: "本館每週一固定休館進行光學儀器校正與水鏡保養，預約日曆已自動略過週一。遇國定連續假期則彈性開放，相關公告將即時更新於本頁參觀資訊區。",
    },
    {
      q: "下雨天適合參觀嗎？S 區中庭會關閉嗎？",
      a: "陰雨天時 A、B、C、D 室內展區照常開放，且柔和漫射光會為 B 區水晶稜鏡帶來更霧感的獨特氣質。S 區露天圓洞中庭在豪雨時將拉起安全警示線，仍可於廊簷下欣賞雨滴落入圓洞的光影變化。",
    },
  ];

  window.EXHIBITION_DATA = {
    artworks,
    zones,
    events,
    ticketTypes,
    timeSlots,
    transitTabs,
    faqs,
  };
})();
