---
{
  title: Yuuka's suspicion,
  date: 2026-12-22,
  ctf: WannaGame Freshman 2026,
  category: web,
  difficulty: Bronze 3,
  tags: [ Path Traversal, Information Disclosure, Access Control ]
}
---

# Đề bài 
You are Hayase Yuuka, a student from Millennium Science School. You have a bit of a tsundere streak, but most importantly, you are VERY, VERY suspicious of your Sensei. He keeps insisting that he isn't hiding anything from you. Hmph! As if you'd believe that! You've decided to sneak into his Shittim Chest and uncover all his little secrets. It's not like you're curious or anything! You're just making sure he isn't wasting school funds on something suspicious. But first, you have to find a way into SCHALE's files. It shouldn't be too hard, right? After all, you're from Millennium Science School!

Author: yuwkaa
# Solution 
Bài này là 1 bài blackbox
![image.png](./image.png)
Ở đây có khu vực SCHALE Records là restricted, ta nhấn vào thì thấy lỗi 403 ![3-image.png](./3-image.png)
Để ý path ở đây là `/schale/files`.

Trang có khá nhiều thông tin nhưng phần hữu ích nhất nằm ở `/posts/yuuka-came-by-again`
![5-image.png](./5-image.png)
-> Thì dựa vào thông tin trên suy ra path ta cần đọc là `/schale/files/students.json`

Ngoài ra thì trang còn mô tả "blog image upload is still working", bật Burp Suite thì nhận thấy có đường dẫn `/api/blogging/files/www?name=cover.jpg`
![4-image.png](./4-image.png)

Vậy ta nghĩ đến việc có thể dùng Path Traversal để đi vòng thông qua `/api` để đến được đường dẫn `/schale/files/students.json`
Vì không biết cần lùi bao nhiêu cấp folder nên sử dụng fuzz từng `../`, nhận thấy payload đúng là `../../../../../schale/files/students.json`
![6-image.png](./6-image.png)
Lướt xuống dưới của response thấy có file `schale_bank_transfer_2026-11.csv` khả nghi, ta dùng payload tương tự để mở file này 
![7-image.png](./7-image.png)
-> Flag:
`W1{1_kn3w_y0u_4r3_h1d1ng_s0m3th1ng_s3ns31}`
