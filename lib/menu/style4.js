module.exports = function(a) {
  const {
    botName: b,
    p: c,
    time: d,
    uptime: e,
    categories: f,
    mentions: g
  } = a;
  const h = f.slice(0, 10).map(i => ({
    title: i.name,
    rows: i.commands.slice(0, 50).map(j => ({
      header: "",
      title: "" + c + j,
      description: "",
      id: "menu_" + j
    }))
  }));
  return {
    text: "🤖 *" + b + "* — Command List",
    footer: "🕐 " + d + "  ⏱️ " + e,
    buttonText: "📂 Select Category",
    sections: h,
    mentions: g
  };
};