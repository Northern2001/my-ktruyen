// The anniversary letter. It unlocks on 11.12.2026 and is opened from that
// day's photo in the countdown grid.
export const letterDate = new Date(2026, 11, 11);

export const letterTitle = "Gửi em, Mông Khánh Truyền";
export const letterSign = "Anh yêu em";
export const letterFrom = "— Bắc";

export const letterParagraphs = [
  "Chào em, bức thư này sẽ được gửi vào hôm kỷ niệm ngày yêu của chúng ta, anh cũng chưa biết mình phải bắt đầu từ đâu cả.",
  "Anh sẽ nói về tuổi thơ của anh trước. Anh cũng không có nhớ nhiều về lúc anh không có bố ở bên, anh chỉ nhớ Bà, Mẹ, Chị anh rất thương anh, vì vậy dù lúc đó gia đình anh thiếu về kinh tế nhưng anh có rất nhiều tình thương từ gia đình. Anh nhớ là hồi bé anh rất nhát và hay bị bắt nạt, thì người bảo vệ anh là chị anh, bà anh thì ăn gì đều để lại cho anh, còn mẹ anh thì đi làm nhiều. Đến lúc bố anh về, được 1 năm, lúc anh lớp 2, là từ đó anh cũng không hay nói chuyện với bố nữa, và cũng từ đó việc học hành không có trong suy nghĩ của anh, càng ngày anh càng nhút nhát. Anh cũng chưa từng nghĩ mình sẽ tự tin, và nghĩ mình sẽ có người thật sự yêu và quan tâm mình.",
  "Hiện tại anh ở tuổi 25, anh cũng chưa biết sau này anh sẽ thế nào. Có đôi lúc anh cũng chỉ muốn thả mình sống cho qua ngày và không muốn cố gắng vì 1 điều gì nữa. Trước khi gặp em thì anh cũng không muốn tiếp tục yêu 1 ai nữa, nhưng em đến bên anh và cho anh những cơ hội, những đèn xanh để anh biết em có để ý đến anh, thì anh mới có suy nghĩ là sẽ tiếp tục yêu, và rồi điều gì đến cũng sẽ đến, anh lại được yêu, và em là người tuyệt vời nhất.",
  "Khi mới yêu em, anh đã rất áp lực vì những gì em đã đạt được, anh đã rất áp lực vì anh nghĩ mình có thể sẽ bị bỏ lại. Nhưng rồi những điều động viên của em dành cho anh khiến anh có thêm tự tin về chính bản thân mình, điều đó khiến anh rất cảm động. Sau khi yêu em lâu, những gì anh nghĩ ban đầu về em đều sai: em rất quan tâm anh, về tất cả mọi thứ em đều để ý hết, và những gì em làm anh đều thầm hiểu hết. Một trong những điều anh lo sợ nhất, nhưng em là người duy nhất khiến anh an tâm về nó.",
  "Anh không biết phải nói thế nào để cho em biết rằng em tuyệt thế nào. Anh ước rằng Mông Khánh Truyền của anh có thể nhìn được rằng em tuyệt thế nào. Đôi lúc anh làm em buồn, anh làm em khóc, nhưng tất cả những điều đó anh không hề muốn, anh mong là em hiểu cho anh nhé.",
  "Em là điều tuyệt vời nhất của anh từ trước đến giờ. Anh sẽ luôn như vậy, mãi mãi như vậy: mãi yêu em, thương em, đối xử nhẹ nhàng với em. Anh sẽ cố gắng cho em nhiều điều tốt đẹp nhất. Anh sẽ không bao giờ bỏ em lại, em sẽ luôn là sự ưu tiên của anh.",
  "Văn của anh em đọc sẽ bị loạn, vì những điều này đều là những suy nghĩ của anh về em. Cuối cùng thì anh chỉ muốn nói là",
];

export function isLetterUnlocked(now: Date) {
  return now.getTime() >= letterDate.getTime();
}
