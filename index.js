(function () {
  // ===== CẤU HÌNH (sửa ở đây) =====
  var CONFIG = {
    // Khung Tết quanh ô nhập chat
    showFrame: true,
    frameUrl: "https://raw.githubusercontent.com/Duy0920/snow/main/tet_frame.png",
    frameScale: 1,     // phóng to/thu nhỏ khung
    frameOffsetX: 0,   // dịch ngang (px): + sang phải, - sang trái
    frameOffsetY: 0,   // dịch dọc (px): + lên, - xuống
    // Nút pháo hoa
    buttonRight: 14,   // cách mép phải màn hình (px)
    buttonGap: 8,      // khoảng cách phía trên khung (px)
    buttonSize: 46,
    // Pháo hoa
    burstsPerPress: 3, // số quả pháo mỗi lần bấm
    particles: 24,     // số tia mỗi quả
    duration: 1500,    // thời gian nổ (ms)
    colors: ["#ff4d4d", "#ffd24d", "#ff8fb8", "#ffffff", "#ffb347", "#c77dff"],
    targets: ["MessagesWrapper", "Messages", "ChatView", "Chat"],
  };
  // =================================

  var metro = vendetta.metro;
  var React = metro.common.React;
  var RN = metro.common.ReactNative;
  var View = RN.View, Text = RN.Text, Animated = RN.Animated, Easing = RN.Easing, Dimensions = RN.Dimensions;
  var Touch = RN.TouchableOpacity;

  function toast(t) { try { vendetta.ui.toasts.showToast(t); } catch (e) {} }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  // ---- Khung Tết ----
  function frameGeometry() {
    var dim = Dimensions.get("window");
    var W = dim.width, H = dim.height;
    var cw = W * 0.965 * CONFIG.frameScale;
    var ch = cw * (330 / 1300);
    var left = W * 0.0166 + CONFIG.frameOffsetX - (cw - W * 0.965) / 2;
    var bottom = H * 0.0248 - cw * (30 / 1300) + CONFIG.frameOffsetY;
    return { W: W, H: H, cw: cw, ch: ch, left: left, bottom: bottom };
  }

  function Frame() {
    if (!CONFIG.showFrame || !CONFIG.frameUrl) return null;
    var g = frameGeometry();
    return React.createElement(RN.Image, {
      pointerEvents: "none",
      source: { uri: CONFIG.frameUrl },
      resizeMode: "stretch",
      style: { position: "absolute", left: g.left, bottom: g.bottom, width: g.cw, height: g.ch },
    });
  }

  // ---- Một quả pháo hoa ----
  function Burst(props) {
    var spec = props.spec;
    var anim = React.useRef(new Animated.Value(0)).current;
    var parts = React.useMemo(function () {
      var arr = [];
      for (var i = 0; i < CONFIG.particles; i++) {
        var a = (i / CONFIG.particles) * Math.PI * 2 + rnd(-0.1, 0.1);
        arr.push({ a: a, d: rnd(60, 130), size: rnd(3.5, 6.5), c: Math.random() < 0.3 ? "#ffffff" : spec.color });
      }
      return arr;
    }, []);

    React.useEffect(function () {
      var t = setTimeout(function () {
        Animated.timing(anim, {
          toValue: 1,
          duration: CONFIG.duration,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }).start(function () { props.onDone(spec.id); });
      }, spec.delay);
      return function () { clearTimeout(t); };
    }, []);

    var opacity = anim.interpolate({ inputRange: [0, 0.02, 0.6, 1], outputRange: [0, 1, 1, 0] });

    return React.createElement(
      View,
      { pointerEvents: "none", style: { position: "absolute", left: spec.x, top: spec.y, width: 1, height: 1 } },
      parts.map(function (p, i) {
        var tx = anim.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(p.a) * p.d] });
        var ty = anim.interpolate({
          inputRange: [0, 0.7, 1],
          outputRange: [0, Math.sin(p.a) * p.d, Math.sin(p.a) * p.d + 45], // rơi xuống nhẹ ở cuối
        });
        return React.createElement(Animated.View, {
          key: i,
          style: {
            position: "absolute",
            width: p.size,
            height: p.size,
            borderRadius: p.size / 2,
            backgroundColor: p.c,
            opacity: opacity,
            transform: [{ translateX: tx }, { translateY: ty }],
          },
        });
      })
    );
  }

  // ---- Lớp phủ: khung + pháo hoa + nút ----
  function Overlay() {
    var st = React.useState([]);
    var bursts = st[0], setBursts = st[1];
    var idRef = React.useRef(0);

    function fire() {
      var g = frameGeometry();
      for (var k = 0; k < CONFIG.burstsPerPress; k++) {
        var spec = {
          id: ++idRef.current,
          x: rnd(g.W * 0.18, g.W * 0.82),
          y: rnd(g.H * 0.12, g.H * 0.5),
          color: CONFIG.colors[Math.floor(Math.random() * CONFIG.colors.length)],
          delay: k * 380,
        };
        (function (s) {
          setBursts(function (b) { return b.length > 12 ? b : b.concat([s]); });
        })(spec);
      }
    }
    function done(id) {
      setBursts(function (b) { return b.filter(function (x) { return x.id !== id; }); });
    }

    var g = frameGeometry();
    var size = CONFIG.buttonSize;

    return React.createElement(
      View,
      { pointerEvents: "box-none", style: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } },
      React.createElement(Frame, { key: "frame" }),
      React.createElement(
        View,
        { key: "fx", pointerEvents: "none", style: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, overflow: "hidden" } },
        bursts.map(function (s) { return React.createElement(Burst, { key: s.id, spec: s, onDone: done }); })
      ),
      React.createElement(
        Touch,
        {
          key: "btn",
          onPress: fire,
          activeOpacity: 0.7,
          style: {
            position: "absolute",
            right: CONFIG.buttonRight,
            bottom: g.bottom + g.ch + CONFIG.buttonGap,
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: "#c42824",
            borderWidth: 2,
            borderColor: "#ecbe60",
            alignItems: "center",
            justifyContent: "center",
          },
        },
        React.createElement(Text, { style: { fontSize: size * 0.5 } }, "🎆")
      )
    );
  }

  var unpatches = [];
  return {
    onLoad: function () {
      try {
        for (var i = 0; i < CONFIG.targets.length; i++) {
          var name = CONFIG.targets[i];
          var mod = metro.findByName(name, false);
          if (!mod || typeof mod.default !== "function") continue;
          unpatches.push(
            vendetta.patcher.after("default", mod, function (args, ret) {
              if (!ret) return ret;
              return React.createElement(
                View,
                { style: { flex: 1 } },
                ret,
                React.createElement(Overlay, { key: "tetchat-overlay" })
              );
            })
          );
          toast("TetChat: đã gắn vào " + name);
          return;
        }
        toast("TetChat: không tìm thấy chỗ gắn, hãy báo lại");
      } catch (e) {
        toast("TetChat lỗi: " + (e && e.message ? e.message : e));
      }
    },
    onUnload: function () {
      unpatches.forEach(function (u) { try { u(); } catch (e) {} });
      unpatches = [];
    },
  };
})()
