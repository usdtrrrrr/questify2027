// scripts/import-csv-and-seed.ts — Import user CSV, validate schema, seed to MongoDB, and link to test
import fs from 'fs';
import path from 'path';
import { parse } from 'csv-parse/sync';
import { MongoClient } from 'mongodb';
import { assertSafeScriptDatabase, resolveScriptDbName } from './lib/prod-guard';
import { computeAnswerHashServer } from '../lib/answer-hash';
import { normalizeQuestionType } from '../lib/question-types';

const CSV_CONTENT = `id,question_text,question_type,options,correct_answer,order_group,image_url,metadata,required,explanation,category,tags,points,source
GM010101,"Ghép nối tên và các định nghĩa
",matching,[],"[""Driver|Một chương trình phần mềm nho nhỏ cho phép hệ điều hành và thiết bị giao tiếp với nhau"",""Boot|Quá trình khởi động của một hệ điều hành. Trong quá trình này hệ điều hành tải tất cả các trình điều khiển phần mềm cho phép các thành phần phần cứng của máy tính giao tiếp với nhau"",""Access Token|Chứa thông tin xác thực bảo mật cho một phiên đăng nhập và xác định người dung và các đặc quyền của người dùng"",""Daemon|Bắt đầu thời gian khởi động và chạy như một quy trình nền để hỗ trợ đa nhiệm"",""Open Source|Bất kì ai cũng có thể lấy mã nguồn và sửa đổi phần mềm miễn phí.""]","[""Driver|Một chương trình phần mềm nho nhỏ cho phép hệ điều hành và thiết bị giao tiếp với nhau"",""Boot|Quá trình khởi động của một hệ điều hành. Trong quá trình này hệ điều hành tải tất cả các trình điều khiển phần mềm cho phép các thành phần phần cứng của máy tính giao tiếp với nhau"",""Access Token|Chứa thông tin xác thực bảo mật cho một phiên đăng nhập và xác định người dung và các đặc quyền của người dùng"",""Daemon|Bắt đầu thời gian khởi động và chạy như một quy trình nền để hỗ trợ đa nhiệm"",""Open Source|Bất kì ai cũng có thể lấy mã nguồn và sửa đổi phần mềm miễn phí.""]",,,FALSE,"• Câu hỏi yêu cầu ghép nối các thuật ngữ hệ điều hành với định nghĩa tương ứng.
• Driver giúp hệ điều hành giao tiếp với phần cứng, Boot là quá trình khởi động.
• Access Token chứa thông tin xác thực, Daemon chạy ngầm hỗ trợ đa nhiệm, và Open Source là phần mềm mã nguồn mở miễn phí.",Technology Foundations,,10,
GM010102,"Chọn đúng hoặc sai cho mỗi phát biểu
",multiple_true_false,,"[""False"",""False"",""True"",""True""]","[""Trình duyệt web là Internet"",""Trình duyệt web là công cụ tìm kiếm (Search Engines)"",""Trình duyệt web là các ứng dụng phần mềm lấy và trình bày thông tin từ World Wide Web (www)"",""Trình duyệt web sử dụng URL để kết nối tới các tài nguyên như trang web, hình ảnh video""]",,,FALSE,"• Cần xác định tính đúng sai của các phát biểu về máy tính.
• Dựa vào kiến thức cơ bản về hệ điều hành và phần cứng để đánh giá.
• Các đáp án True/False phản ánh chính xác đặc điểm của từng khái niệm được nhắc đến.",Technology Foundations,,10,
GM010103," Bạn vừa đăng ký tài khoản Google. Tài khoản của bạn sử dụng đăng nhập một lần SSO.
 Ba lợi ích của đăng nhập một lần.
",multiple_choice,"[""Bạn có bảo mật mạnh mẽ hơn."",""Bạn chỉ cần nhớ một tập hợp các chi tiết đăng nhập."",""SSO thuộc sở hữu và điều hành của chính phủ"",""Sau khi đăng nhập, bạn có thể truy cập email bộ nhớ tài liệu, ứng dụng và các trang web khác của  mình với toàn quyền truy cập."",""Thông tin xác thực được lưu trữ trên Amazon, Facebook, và Google"",""Bạn có thể đăng nhập mà không cần sử dụng mật khẩu""]","[""Bạn chỉ cần nhớ một tập hợp các chi tiết đăng nhập."",""Bạn có bảo mật mạnh mẽ hơn."",""Sau khi đăng nhập, bạn có thể truy cập email bộ nhớ tài liệu, ứng dụng và các trang web khác của  mình với toàn quyền truy cập.""]",,,,FALSE,"• SSO (Single Sign-On) cho phép người dùng đăng nhập một lần để truy cập nhiều dịch vụ.
• Lợi ích chính là giảm số lượng mật khẩu cần nhớ và quản lý quyền truy cập tập trung.
• Nó cũng giúp tăng cường bảo mật khi kết hợp với các biện pháp xác thực mạnh.",Safety and Security,,10,
GM010104," Ghép từng khái niệm về ứng dụng phần mềm với định nghĩa của nó
",matching,[],"[""Application|Được thiết kế để thực hiện nhiều chức năng khác nhau"",""App|Được thiết kế cho một  mục đích duy nhất"",""Web-based Applications|Chạy từ đám mây"",""Desktop Application|Phải được cài đặt lên máy tính trước khi nó có thể chạy""]","[""Application|Được thiết kế để thực hiện nhiều chức năng khác nhau"",""App|Được thiết kế cho một  mục đích duy nhất"",""Web-based Applications|Chạy từ đám mây"",""Desktop Application|Phải được cài đặt lên máy tính trước khi nó có thể chạy""]",,,FALSE,"• Câu hỏi phân biệt các loại phần mềm khác nhau.
• Application đa chức năng, App thường đơn chức năng.
• Web-based chạy trên đám mây, còn Desktop phải cài đặt cục bộ trên máy.",Technology Foundations,,10,
GM010105,Phát biểu liên quan đến phần mềm mã nguồn mở và độc quyền. Chọn Đúng hoặc Sai:,multiple_true_false,[],"[""True"",""True"",""False"",""False"",""True"",""True""]","[""Mã nguồn mở đề cập đến mà nguồn có sẵn cho mọi người truy cập và sửa đổi"",""Phần mềm độc quyền đề cập đến phần mềm được sở hữu bởi một cá nhân hoặc công ty đã phát triển nó"",""Phần mềm độc quyền thường miễn phí"",""Phần mềm nguồn mở thường được bán thương mại"",""Phần mềm độc quyền thường có hỗ trợ kỹ thuật"",""Phần mềm nguồn mở thường không có hỗ trợ kỹ thuật hoặc chỉ được hỗ trợ bởi các diễn đàn cộng đồng""]",,,FALSE,"• Mã nguồn mở cho phép người dùng tự do xem và sửa đổi mã nguồn.
• Phần mềm độc quyền thuộc sở hữu của một cá nhân hoặc tổ chức và bị hạn chế quyền sửa đổi.
• Các đáp án đúng/sai phản ánh đúng bản quyền và quyền hạn của từng loại phần mềm.",Technology Foundations,,10,
GM010106,"Bạn chụp rất nhiều ảnh và cần thêm dung lượng lưu trữ dữ liệu trên máy tính của mình. Bạn chọn thiết bị lưu trữ nào ? (Chọn 3)
",multiple_choice,"[""Hard Disk Drive (HDD)"",""Flash ROM"",""ROM"",""Solid State Drive (SSD)"",""USB Flash Drive"",""RAM""]","[""Hard Disk Drive (HDD)"",""Solid State Drive (SSD)"",""USB Flash Drive""]",,,,FALSE,"• HDD, SSD và USB là các thiết bị lưu trữ dữ liệu không bay hơi.
• RAM và ROM là bộ nhớ trong, không dùng để lưu trữ dữ liệu cá nhân lâu dài.
• Do đó, HDD, SSD và USB là các lựa chọn chính xác để tăng dung lượng lưu trữ.",Technology Foundations,,10,
GM010107," Đối với mỗi phát biểu liên quan đến hệ điều hành thiết bị di động, hãy chọn Đúng hoặc Sai:
",multiple_true_false,,"[""True"",""False"",""True"",""True""]","[""Hệ điều hành cài trên khoảng 70% thiết bị di động trên thế giới là Android"",""IOS có nhiều ứng dụng hơn cho Android"",""Ứng dụng dành cho IOS có xu hướng ít gặp vấn đề bảo mật hơn ứng dụng dành cho Android"",""Hệ điều hành IOS được cài trên thiết bị di động trên thế giới chiếm khoảng 30%""]",,,FALSE,"• Hệ điều hành di động được thiết kế riêng cho điện thoại thông minh và máy tính bảng.
• Chúng quản lý tài nguyên và cung cấp giao diện người dùng cảm ứng.
• Các phát biểu đúng mô tả chính xác tính năng của hệ điều hành di động.",Technology Foundations,,10,
GM010108,"Có ba Hệ điều hành máy tính để bàn chính: Windows, MacOS, và Linux. Các Hệ điều hành này có các chức năng chính gì ? (Chọn 3)
",multiple_choice,"[""Cung cấp giao diện người dùng"",""Cung cấp dịch vụ cho phần mềm ứng dụng"",""Cung cấp bảo mật chống hack 100%"",""Cung cấp trò chơi điện tử"",""Quản lý các dịch vụ điện thoại và nhắn tin"",""Quản lý tài nguyên, chẳng hạn như CPU, bộ nhớ, ỗ đĩa và thiết bị ngoại vi""]","[""Cung cấp giao diện người dùng"",""Cung cấp dịch vụ cho phần mềm ứng dụng"",""Quản lý tài nguyên, chẳng hạn như CPU, bộ nhớ, ỗ đĩa và thiết bị ngoại vi""]",,,,FALSE,"• Hệ điều hành là phần mềm nền tảng quản lý phần cứng và phần mềm.
• Chức năng chính bao gồm cung cấp giao diện người dùng và quản lý tài nguyên (CPU, RAM).
• Nó cũng cung cấp các dịch vụ cần thiết cho phần mềm ứng dụng hoạt động.",Technology Foundations,,10,
GM010109,"Bạn đang gặp khó khăn khi gửi và nhận thông tin. Làm cách nào có thể xác định xem thiết bị của mình có kết nối internet hay không?
",single_choice,"[""Mở trình duyệt"",""Hãy thử gửi một tin nhắn"",""Tải xuống ứng dụng SpeedTest"",""Thử lưu một tập tin""]","[""Mở trình duyệt""]",,,,FALSE,"• Mở trình duyệt và truy cập một trang web là cách nhanh nhất để kiểm tra kết nối.
• Nếu trang web tải thành công, thiết bị đã được kết nối internet.
• Các phương pháp khác như gửi tin nhắn có thể phụ thuộc vào dịch vụ mạng di động.",Technology Foundations,,10,
GM010110," Các bước khắc phục sự cố Internet
",ordering,"[""Kiểm tra phần cứng"",""Sử dụng ipconfig"",""Sử dụng ping hay tracert"",""Thực hiện kiểm tra DNS"",""Liên hệ với ISP"",""Kiểm tra tính năng bảo vệ chống virus và phần mềm độc hại""]","[""Kiểm tra phần cứng"",""Sử dụng ipconfig"",""Sử dụng ping hay tracert"",""Thực hiện kiểm tra DNS"",""Liên hệ với ISP"",""Kiểm tra tính năng bảo vệ chống virus và phần mềm độc hại""]","[""Kiểm tra phần cứng"",""Sử dụng ipconfig"",""Sử dụng ping hay tracert"",""Thực hiện kiểm tra DNS"",""Liên hệ với ISP"",""Kiểm tra tính năng bảo vệ chống virus và phần mềm độc hại""]",,,FALSE,"• Quy trình khắc phục sự cố mạng đi từ kiểm tra vật lý đến phần mềm.
• Bắt đầu bằng kiểm tra cáp/phần cứng, sau đó dùng các lệnh mạng như ipconfig và ping.
• Cuối cùng, liên hệ ISP hoặc quét virus nếu các bước trên không giải quyết được.",Technology Foundations,,10,
GM010111," Bạn vừa mở một tài khoản facebook.  Một trong những người bạn của bạn tuyên bố rằng cô ấy đã bị đánh cắp danh tính của mình trên một trang mạng xã hội và không muốn điều đó xảy ra với mình.
Bạn nên thực hiện 3 biện pháp phòng ngừa nào để bảo vệ dữ liệu cá nhân của mình khi trực tuyến?
",multiple_choice,"[""Đừng công khai năm sinh của bạn"",""Không đăng bất kỳ ảnh nào của bạn"",""Sử dụng tên và vị trí giả"",""Không đăng địa chỉ đường phố của bạn"",""Không bao giờ sử dụng thẻ tín dụng để thanh toán bất cứ thứ gì trực tuyến"",""Nếu trang web yêu cầu số điện thoại của bạn hãy đảm bảo rằng nó sẽ được giữ kín""]","[""Đừng công khai năm sinh của bạn"",""Không đăng địa chỉ đường phố của bạn"",""Nếu trang web yêu cầu số điện thoại của bạn hãy đảm bảo rằng nó sẽ được giữ kín""]",,,,FALSE,"• Thông tin cá nhân nhạy cảm như năm sinh, địa chỉ, số điện thoại có thể bị kẻ gian lợi dụng.
• Hạn chế chia sẻ công khai các thông tin này giúp ngăn chặn đánh cắp danh tính.
• Luôn kiểm tra thiết lập quyền riêng tư trên các trang mạng xã hội.",Safety and Security,,10,
GM010112," Giáo viên đã cảnh báo bạn về việc bảo vệ danh tính trực tuyến của bạn. Ba hoạt động nào giúp xác định danh tính kỹ thuật số của bạn?
Chọn 3",multiple_choice,"[""Có nhiều tài khoản email"",""Chỉ đăng từ điện thoại không bao giờ đăng nhập từ máy tính"",""Phương tiện được đăng bởi những người khác, mà bạn chia sẻ với bạn bè của mình"",""Nhận xét bạn đăng hoặc tweet"",""Hồ sơ của bạn (Your profile)"",""Sử dụng twitter và Snapchat thay vì Facebook""]","[""Phương tiện được đăng bởi những người khác, mà bạn chia sẻ với bạn bè của mình"",""Nhận xét bạn đăng hoặc tweet"",""Hồ sơ của bạn (Your profile)""]",,,,FALSE,"• Danh tính kỹ thuật số được hình thành từ mọi hoạt động của bạn trên internet.
• Bao gồm thông tin trên hồ sơ cá nhân, các bài đăng, bình luận và nội dung bạn chia sẻ.
• Những thông tin này tạo nên hình ảnh trực tuyến của bạn trong mắt người khác.",Digital Citizenship,,10,
GM010113,"Tại sao bạn nên tránh đăng ảnh hạ nhục, quấy rối mọi người hoặc ủng hộ những ý tưởng tiêu cực như tự sát hoặc khủng bố trực tuyến?
",single_choice,"[""Bạn có thể bị phạt"",""Bạn có thể chọc giận nhầm người"",""Không hợp pháp"",""Danh tính trực tuyến của bạn được hình thành bởi những gì bạn đăng""]","[""Danh tính trực tuyến của bạn được hình thành bởi những gì bạn đăng""]",,,,FALSE,"• Mọi nội dung bạn đăng tải đều góp phần xây dựng danh tính kỹ thuật số của bạn.
• Đăng nội dung tiêu cực, hạ nhục người khác sẽ để lại ấn tượng xấu và hậu quả lâu dài.
• Internet lưu trữ thông tin vĩnh viễn, do đó cần cẩn trọng với mọi phát ngôn.",Digital Citizenship,,10,
GM010114, Một bài đăng trên Facebook đưa ra một số câu nói đang được rất nhiều người chia sẻ. Làm thế nào bạn có thể xác định liệu các câu nói đó là đúng?,single_choice,"[""Tìm kiếm thông tin trực tuyến và cố gắng tìm tài nguyên gốc của nó"",""Tất cả mọi thứ được đăng trên internet là sự thật"",""Nếu tôi muốn tin thì thông tin đó phải là sự thật"",""Nếu nhiều người đang chia sẻ và bình luận thì thông tin đó phải là sự thật""]","[""Tìm kiếm thông tin trực tuyến và cố gắng tìm tài nguyên gốc của nó""]",,,,FALSE,"• Thông tin trên mạng xã hội thường chưa được kiểm chứng và dễ bị sai lệch.
• Cần đối chiếu thông tin với các nguồn tin cậy và tìm kiếm bản gốc để xác minh.
• Không nên tin tưởng mù quáng vào số lượng lượt chia sẻ hay bình luận.",Information Management,,10,
GM010115,"Bạn đã thu thập thông tin từ trang web để trích dẫn, nhưng nó thiếu một số thông tin.
Bạn cần thêm thông tin gì vào cuối trích dẫn sau trang web sau?
	Trích dẫn: Dịch vụ Công viên Quốc gia, tháng 3 năm 2020, Công viên Quốc gia Yellowstone: Động đất, truy cập ngày 1 tháng 7 năm 2020 từ trang web Công viên Quốc gia Yellowstone.
",hotspot,[],[],[],https://i.postimg.cc/dQ8DdG9D/LV1GM1C15.png,"[{""id"":""zone_1777445044309"",""label"":""URL "",""x"":0.4658385093167702,""y"":1.183175576589788,""width"":82.14285714285714,""height"":4.2660978536195175,""isCorrect"":true},{""id"":""zone_1778381242114"",""label"":""Target 2"",""x"":59.3167701863354,""y"":37.316691107852286,""width"":4.813664596273291,""height"":5.972536995067323,""isCorrect"":false},{""id"":""zone_1778381249274"",""label"":""Target 3"",""x"":65.21739130434783,""y"":37.316691107852286,""width"":24.689440993788807,""height"":5.972536995067323,""isCorrect"":false},{""id"":""zone_1778381256802"",""label"":""Target 4"",""x"":11.024844720496894,""y"":28.14458072257032,""width"":31.83229813664596,""height"":8.958805492600984,""isCorrect"":false},{""id"":""zone_1778381261034"",""label"":""Target 5"",""x"":11.180124223602485,""y"":49.688374883348885,""width"":40.6832298136646,""height"":5.1193174243434285,""isCorrect"":false},{""id"":""zone_1778381267418"",""label"":""Target 6"",""x"":11.335403726708075,""y"":55.234302093054254,""width"":21.894409937888206,""height"":5.1193174243434285,""isCorrect"":false},{""id"":""zone_1778381277770"",""label"":""Target 7"",""x"":12.111801242236025,""y"":64.40641247833622,""width"":77.95031055900621,""height"":35.40861218504199,""isCorrect"":false}]",FALSE,"• Trích dẫn nguồn từ internet cần đầy đủ thông tin để người đọc có thể kiểm chứng.
• Tuyên bố truy cập bao gồm URL và ngày truy cập là rất quan trọng đối với nguồn web.
• Điều này giúp xác định phiên bản của trang web tại thời điểm bạn lấy thông tin.",Content Creation,,10,
GM010116,"Hãy chọn Đúng hoặc Sai cho mỗi phát biểu sau
",multiple_true_false,,"[""True"",""False"",""False""]","[""Hộp tìm kiếm ở góc trên bên phải của Windows Explorer (PC) hoặc Finder (MacOS) có thể tìm thấy nội dung bên trong tập tin "",""Internet Explorer (PC) hoặc Safari (MacOS) có thể tìm kiếm nội dung trong tập tin chưa được mở trên ổ cứng của bạn"",""Bất kỳ người dùng nào trên internet đều có thể định vị thông tin nội dung trong tập tin lưu trữ trên máy tính của bạn ""]",,,FALSE,"• Đánh giá tính chính xác của các phát biểu dựa trên kiến thức tin học cơ bản.
• Các đáp án True/False phản ánh đúng hoặc sai bản chất của vấn đề được nêu.
• Đọc kỹ từng phát biểu để đưa ra lựa chọn chính xác.",Digital Citizenship,,10,
GM010117,"Bạn đang chỉnh sửa một tài liệu mà bạn đã viết trước đó. Bây giờ bạn muốn lưu các thay đổi của mình. Nhấp vào tính năng sẽ lưu các thay đổi bạn đã thực hiện đối với tài liệu này.
",hotspot,[],[],[],https://i.postimg.cc/T2rhmncY/LV1GM1C17.png,"[{""id"":""zone_1776998044793"",""label"":""SAVE"",""x"":0.4200178229091781,""y"":-0.2801507388217904,""width"":2.607236999760364,""height"":4.01335639184255,""isCorrect"":true}]",FALSE,"• Để lưu các thay đổi trên tài liệu, bạn cần sử dụng tính năng Save.
• Nút Save thường có biểu tượng đĩa mềm hoặc nằm trong menu File.
• Việc lưu thường xuyên giúp tránh mất dữ liệu khi có sự cố.",Content Creation,,10,
GM010118,"Cách tốt nhất để xác định vị trí tham khảo và ghi công các nguồn trực tuyến là gì?
",single_choice,"[""Tài liệu nghiên cứu của người khác"",""Thư viện trường học (School library)"",""Các trang mạng xã hội"",""Công cụ tìm kiếm (Search engines)""]","[""Công cụ tìm kiếm (Search engines)""]",,,,FALSE,"• Công cụ tìm kiếm (như Google, Bing) là phương tiện hiệu quả nhất để tìm kiếm thông tin trên internet.
• Chúng lập chỉ mục hàng tỷ trang web, giúp bạn nhanh chóng tìm thấy các nguồn tài liệu cần thiết.
• Các thư viện hay mạng xã hội có phạm vi tìm kiếm hạn chế hơn.",Content Creation,,10,
GM010119," Khi trích dẫn thông tin được xuất bản trên web, bạn nên bao gồm một tuyên bố truy cập cho biết khi nào và ở đâu trên web mà bạn đã truy cập thông tin.
Bạn nên đưa ba mục nào trong tuyên bố truy cập trích dẫn của mình? (Chọn ba)
",multiple_choice,"[""Tên của trang web"",""Tên tác giả hoặc tổ chức"",""Ngày trang được đăng"",""Chủ đề bạn đang tìm kiếm"",""URL hoặc địa chỉ của trang web"",""Ngày bạn truy cập trang web"",""Chủ đề  bạn đang tìm kiếm""]","[""URL hoặc địa chỉ của trang web"",""Ngày bạn truy cập trang web"",""Tên của trang web""]",[],,,FALSE,"• Tuyên bố truy cập cho biết chính xác vị trí và thời điểm bạn lấy thông tin.
• URL cung cấp địa chỉ trực tiếp đến trang web.
• Ngày truy cập rất quan trọng vì nội dung trang web có thể thay đổi theo thời gian.",Content Creation,,10,
GM010120,"Bạn vừa nhận được một điện thoại thông minh mới và muốn đảm bảo rằng mọi tập tin cá nhân sẽ không bị mất nếu điện thoại của bạn bị mất hoặc hỏng.Bạn quyết định bật tính năng tự động sao lưu bằng dịch vụ đám mây đi kèm với điện thoại của mình. Bạn nên thường xuyên sao lưu mục nào trên điện thoại thông minh của mình?
Chọn 3",multiple_choice,"[""Hệ điều hành"",""Ứng dụng"",""Thẻ SIM"",""Các tin nhắn"",""Hình ảnh"",""Danh bạ liên hệ""]","[""Các tin nhắn"",""Hình ảnh"",""Danh bạ liên hệ""]",,,,FALSE,"• Dữ liệu cá nhân như tin nhắn, hình ảnh và danh bạ là những thông tin quan trọng và khó khôi phục nhất.
• Hệ điều hành và ứng dụng có thể dễ dàng tải lại từ cửa hàng ứng dụng.
• Sao lưu thường xuyên giúp bảo vệ dữ liệu cá nhân khỏi mất mát do hỏng hóc thiết bị.",Information Management,,10,
GM010121,Hai thông số nào thường dùng cài đặt khi in? Chọn 2,multiple_choice,"[""In trong suốt"", ""In hai dòng cùng một lúc"", ""Số trang trình chiếu Slide trên mỗi trang"", ""In bao nhiêu trang trên mỗi tờ"", ""In ba dòng cùng một lúc""]","[""Số trang trình chiếu Slide trên mỗi trang"", ""In bao nhiêu trang trên mỗi tờ""]",[],,,TRUE,"• Khi in tài liệu hoặc bài thuyết trình, bạn có thể tùy chỉnh bố cục in để tiết kiệm giấy.
• Tùy chọn in nhiều trang trình chiếu hoặc nhiều trang tài liệu trên một tờ giấy là rất phổ biến.
• Các tùy chọn này giúp tối ưu hóa việc sử dụng giấy và mực in.",Technology Foundations,,10,
GM010122,Lựa chọn nào là hai phương pháp in? (Chọn hai),multiple_choice,"[""In đến một tập tin PDF"",""In từ web"",""In từ máy vẽ"",""In đến một DVD"",""In đến một email""]","[""In đến một tập tin PDF"",""In từ web""]",[],,,TRUE,"• In không chỉ giới hạn ở việc xuất ra giấy vật lý.
• ""In đến PDF"" (Print to PDF) là một phương pháp lưu tài liệu dưới dạng tệp PDF điện tử.
• In trực tiếp từ trình duyệt web cũng là một phương pháp phổ biến để xuất thông tin trực tuyến.",Technology Foundations,,10,
GM010123,Chọn Đúng hoặc Sai cho mỗi phát biểu sau:,multiple_true_false,[],"[""True"",""False"",""False"",""True"",""True"",""True""]","[""Facebook là trang web truyền thông xã hội phổ biến nhất để đăng và chia sẻ nội dung"",""Không có yêu cầu về độ tuổi tối thiểu để có tài khoản trên YouTube"",""Instagram chỉ khả dụng cho người dùng IOS của Apple"",""WeChat đã được mô tả là \""ứng dụng cho mọi thứ\"" của Trung Quốc"",""Trong Snapchat, hình ảnh và tin nhắn chỉ khả dụng trong một thời gian ngắn trước khi không thể truy cập được"",""Bạn chỉ có thể chia sẻ trên Pinterest nếu bạn tải lên một hình ảnh.""]",,,TRUE,"• Các phát biểu kiểm tra kiến thức về các thao tác và khái niệm máy tính cơ bản.
• Đáp án phản ánh tính chính xác của từng nhận định được đưa ra.
• Cần hiểu rõ chức năng của từng thành phần để đánh giá đúng/sai.",Technology Foundations,,10,
GM010124, Bạn vừa tạo một tài khoản mới trên một trang mạng xã hội. Bạn phải cân nhắc điều gì trước khi đăng và chia sẻ trên một trang mạng xã hội? (Chọn hai),multiple_choice,"[""Yêu cầu về độ tuổi tối thiểu có thể khác nhau trên mỗi trang mạng xã hội"", ""Yêu cầu độ tuổi tối thiểu trên tất cả các trang mạng xã hội là 13 tuổi"", ""Mỗi trang mạng xã hội đều có những nguyên tắc riêng mà bạn phải tuân theo"", ""Bạn có thể đăng và chia sẻ bất cứ thứ gì bạn muốn trên một trang mạng xã hội"", ""Tất cả các trang mạng xã hội đều có các nguyên tắc giống nhau mà bạn phải tuân theo""]","[""Yêu cầu về độ tuổi tối thiểu có thể khác nhau trên mỗi trang mạng xã hội"", ""Mỗi trang mạng xã hội đều có những nguyên tắc riêng mà bạn phải tuân theo""]",[],,,TRUE,"• Mỗi nền tảng mạng xã hội có các điều khoản dịch vụ và độ tuổi tối thiểu khác nhau.
• Người dùng phải tuân thủ các nguyên tắc cộng đồng riêng biệt của từng trang web.
• Không phải mọi nội dung đều được phép đăng tải tự do trên tất cả các nền tảng.",Digital Citizenship,,10,
GM010125, Câu nào sau đây chứng tỏ việc sử dụng ngôn ngữ hòa nhập (không phân biệt giới tính)?,single_choice,"[""Hey, bros! Where are we meeting? Này, anh em (bros)! Chúng ta gặp nhau ở đâu?"", ""Này, các bạn gái! Chúng ta gặp nhau ở đâu?"", ""Xin chào mọi người! Chúng ta gặp nhau ở đâu?"", ""Chào các cậu (guys)! Chúng ta gặp nhau ở đâu?""]","[""Xin chào mọi người! Chúng ta gặp nhau ở đâu?""]",[],,,TRUE,"• Ngôn ngữ hòa nhập tránh sử dụng các từ ngữ phân biệt giới tính hoặc chỉ hướng tới một nhóm cụ thể.
• ""Mọi người"" là một từ trung tính, bao hàm tất cả các đối tượng tham gia.
• Các từ như ""bros"", ""các bạn gái"", ""guys"" mang tính phân biệt giới tính hoặc thân mật quá mức.",Communication,,10,
GM010126, Ghép phản hồi email với phát biểu thích hợp,matching,[],"[""Reply|Được sử dụng khi bạn chỉ trả lời người gửi email."",""Bcc|Được sử dụng khi bạn muốn gửi cho ai đó một bản sao của email nhưng không muốn những người nhận khác thấy chúng đã được bao gồm."",""Forward|Được sử dụng khi bạn muốn gửi một email bạn đã nhận được cho người khác."",""Reply All|Được sử dụng khi tất cả người nhận email gốc cần xem phản hồi của bạn."",""To|Được sử dụng khi bạn soạn email và gửi email đến người nhận."",""Cc|Được sử dụng khi bạn muốn đưa sếp của mình vào phản hồi email của đồng nghiệp""]","[""Reply|Được sử dụng khi bạn chỉ trả lời người gửi email."",""Bcc|Được sử dụng khi bạn muốn gửi cho ai đó một bản sao của email nhưng không muốn những người nhận khác thấy chúng đã được bao gồm."",""Forward|Được sử dụng khi bạn muốn gửi một email bạn đã nhận được cho người khác."",""Reply All|Được sử dụng khi tất cả người nhận email gốc cần xem phản hồi của bạn."",""To|Được sử dụng khi bạn soạn email và gửi email đến người nhận."",""Cc|Được sử dụng khi bạn muốn đưa sếp của mình vào phản hồi email của đồng nghiệp""]",,,TRUE,"• Các tính năng email phục vụ các mục đích gửi và phản hồi khác nhau.
• Reply gửi lại cho người gửi, Reply All gửi cho tất cả mọi người trong luồng.
• Cc dùng để đồng kính gửi, Bcc dùng để gửi ẩn danh sách người nhận.",Communication,,10,
GM010127,Chọn Đúng hoặc Sai mỗi phát biểu sau:,multiple_true_false,[],"[""True"", ""False"", ""True"", ""False""]","[""Cộng tác kỹ thuật số giúp tiết kiệm chi phí đi lại"", ""Cộng tác kỹ thuật số là cách tốt nhất để hình thành tình bạn thân thiết"", ""Cộng tác kỹ thuật số giúp việc thu hút những người có chuyên môn về các chủ đề cụ thể trở nên dễ dàng hơn"", ""Hợp tác kỹ thuật số kém linh hoạt hơn các cuộc họp trực tiếp""]",,,TRUE,"• Đánh giá tính chính xác của các phát biểu về giao tiếp và an toàn trực tuyến.
• Các đáp án được xác định dựa trên các nguyên tắc cơ bản về bảo mật và nghi thức mạng.
• Hiểu rõ các khái niệm này giúp giao tiếp an toàn và hiệu quả hơn.",Communication,,10,
GM010128, Phát biểu nào nói về truyền thông đồng bộ và truyền thông không đồng bộ là đúng? Chọn 2,multiple_choice,"[""Truyền thông đồng bộ là công nghệ cũ và không còn được sử dụng"", ""Truyền thông không đồng bộ không sử dụng đồng bộ thời gian thực, chẳng hạn như email hoặc nhắn tin"", ""Không đồng bộ đắt hơn truyền thông đồng bộ"", ""Truyền thông không đồng bộ nhanh hơn đồng bộ"", ""Truyền thông đồng bộ trong thời gian thực, chẳng hạn như một cuộc gọi điện thoại""]","[""Truyền thông không đồng bộ không sử dụng đồng bộ thời gian thực, chẳng hạn như email hoặc nhắn tin"", ""Truyền thông đồng bộ trong thời gian thực, chẳng hạn như một cuộc gọi điện thoại""]",[],,,TRUE,"• Truyền thông đồng bộ diễn ra theo thời gian thực, yêu cầu các bên tham gia cùng lúc (ví dụ: gọi điện).
• Truyền thông không đồng bộ cho phép phản hồi sau một khoảng thời gian (ví dụ: email, tin nhắn).
• Cả hai phương pháp đều có ưu điểm riêng và được sử dụng rộng rãi.",Communication,,10,
GM010129, Ghép tên với các định nghĩa tương ứng.,matching,[],"[""Ransomware|Khóa máy tính của bạn cho đến khi thu được một khoản tiền thanh toán"",""Trojan|Phần mềm độc hại tự mô tả sai để có vẻ hữu ích, quen thuộc hoặc thú vị nhằm thuyết phục nạn nhân cài đặt phần mềm đó"",""Malware|Một thuật ngữ rộng dùng để chỉ nhiều loại chương trình độc hại, chẳng hạn như adware, bots, bugs, rootkits, spyware, Trojan horses, viruses, và worms."",""Spyware|Được cài đặt trên máy tính mà chủ sở hữu không biết để thu thập thông tin cá nhân của chủ sở hữu"",""Virus|Một chương trình máy tính độc hại tự tái tạo bằng cách sao chép chính nó sang một chương trình khác"",""Phishing|Cố gắng đánh lừa ai đó chia sẻ thông tin nhạy cảm như mật khẩu và số thẻ tín dụng""]","[""Ransomware|Khóa máy tính của bạn cho đến khi thu được một khoản tiền thanh toán"",""Trojan|Phần mềm độc hại tự mô tả sai để có vẻ hữu ích, quen thuộc hoặc thú vị nhằm thuyết phục nạn nhân cài đặt phần mềm đó"",""Malware|Một thuật ngữ rộng dùng để chỉ nhiều loại chương trình độc hại, chẳng hạn như adware, bots, bugs, rootkits, spyware, Trojan horses, viruses, và worms."",""Spyware|Được cài đặt trên máy tính mà chủ sở hữu không biết để thu thập thông tin cá nhân của chủ sở hữu"",""Virus|Một chương trình máy tính độc hại tự tái tạo bằng cách sao chép chính nó sang một chương trình khác"",""Phishing|Cố gắng đánh lừa ai đó chia sẻ thông tin nhạy cảm như mật khẩu và số thẻ tín dụng""]",,,TRUE,"• Câu hỏi yêu cầu phân biệt các loại phần mềm độc hại phổ biến.
• Ransomware tống tiền, Trojan giả mạo phần mềm hợp pháp, Virus tự sao chép.
• Spyware đánh cắp thông tin, Phishing lừa đảo người dùng cung cấp dữ liệu nhạy cảm.",Technology Foundations,,10,
GM010130, Bạn có một chiếc điện thoại thông minh. Bạn bè của bạn đã phát hiện ra một ứng dụng có thể hiển thị trên bản đồ nơi đặt điện thoại thông minh của bạn. Họ muốn bạn tải xuống cùng một ứng dụng để họ có thể biết vị trí của bạn mọi lúc. >>> Ứng dụng có thể lập bản đồ vị trí điện thoại thông minh của bạn sử dụng công nghệ nào?,single_choice,"[""Navigation Tracking"", ""Spyware"", ""Social media"", ""Mapping""]","[""Navigation Tracking""]",[],,,TRUE,"• Navigation Tracking (Theo dõi điều hướng) sử dụng GPS và dữ liệu mạng để xác định vị trí thiết bị.
• Tính năng này cho phép các ứng dụng bản đồ hiển thị vị trí của bạn theo thời gian thực.
• Nó cũng tiềm ẩn rủi ro về quyền riêng tư nếu bị lạm dụng.",Technology Foundations,,10,
GM010131," Bạn có một chiếc điện thoại thông minh. Trong buổi học hôm nay, bạn đã học về các vấn đề bảo mật cá nhân liên quan đến tính năng theo dõi điều hướng. Hai hoạt động trực tuyến phổ biến nào cho biết khả năng bảo mật cá nhân của bạn bằng cách theo dõi điều hướng ? Chọn 2",multiple_choice,"[""Đăng lên Blog"", ""Chơi trò chơi trực tuyến"", ""Tải lên ảnh nghỉ hè năm ngoái"", ""Đăng thông tin vị trí với một bức ảnh tự sướng vừa chụp"", ""Check in vị trí thực của bạn trên các trang mạng xã hội""]","[""Đăng thông tin vị trí với một bức ảnh tự sướng vừa chụp"", ""Check in vị trí thực của bạn trên các trang mạng xã hội""]",[],,,TRUE,"• Đăng ảnh có gắn thẻ địa lý (geotag) vô tình tiết lộ vị trí hiện tại của bạn.
• Việc ""check-in"" trên mạng xã hội công khai trực tiếp nơi bạn đang ở.
• Những hành động này có thể gây rủi ro về an ninh cá nhân nếu bị kẻ xấu theo dõi.",Safety and Security,,10,
GM010132, Một trong những giáo viên của bạn nói rằng bạn nên thay đổi cài đặt trình duyệt của mình để sử dụng chế độ duyệt web ở chế độ riêng tư. Lợi ích của duyệt web ở chế độ riêng tư là gì?,single_choice,"[""Không thể nhìn thấy các gói tin được gửi nhận qua mạng trường học của bạn"", ""Tên của bạn được giữ kín"", ""Không có lịch sử, cookie, mật khẩu hoặc tệp tạm thời nào được ghi lại trên máy tính"", ""Đăng nhập máy tính và mật khẩu của bạn bị vô hiệu hóa""]","[""Không có lịch sử, cookie, mật khẩu hoặc tệp tạm thời nào được ghi lại trên máy tính""]",[],,,TRUE,"• Chế độ duyệt web ẩn danh/riêng tư ngăn trình duyệt lưu lại lịch sử truy cập, cookie và dữ liệu biểu mẫu.
• Tính năng này giúp bảo vệ quyền riêng tư khi sử dụng máy tính chung.
• Tuy nhiên, nó không ẩn hoạt động của bạn khỏi nhà cung cấp dịch vụ mạng hoặc trang web bạn truy cập.",Safety and Security,,10,
GM010133," Bạn nghi ngờ mật khẩu yêu thích của mình đã bị xâm phạm trên một trong các trang mạng xã hội của bạn. Bạn sử dụng cùng một mật khẩu trên nhiều trang web, bao gồm cả trang web ngân hàng của bạn, vì vậy bạn muốn đặt lại mật khẩu của mình. Nhấp vào tính năng nào để đặt lại mật khẩu của mình?",hotspot,[],"[""Reset Password Zone""]",[],https://i.postimg.cc/XNwXF9gv/LV1GM1C33.png,"[{""id"":""zone_1777445112324"",""label"":""FORGOT PASSWORD"",""x"":76.68711656441718,""y"":70.20812950280174,""width"":8.128834355828218,""height"":5.4078093035666654,""isCorrect"":true},{""id"":""zone_1778381323786"",""label"":""Target 2"",""x"":77.48447204968944,""y"":58.48041422782531,""width"":20.807453416149073,""height"":6.627645204862674,""isCorrect"":false},{""id"":""zone_1778381331066"",""label"":""Target 3"",""x"":87.5776397515528,""y"":66.83701035569564,""width"":6.987577639751549,""height"":3.7460603331832374,""isCorrect"":false},{""id"":""zone_1778381341274"",""label"":""Target 4"",""x"":87.5776397515528,""y"":71.4475461503827,""width"":10.40372670807453,""height"":4.610535794687081,""isCorrect"":false},{""id"":""zone_1778381353466"",""label"":""Target 5"",""x"":76.5527950310559,""y"":52.42908599729852,""width"":14.75155279503106,""height"":4.322377307519126,""isCorrect"":false}]",TRUE,"• Khi nghi ngờ mật khẩu bị lộ, việc đầu tiên cần làm là thay đổi mật khẩu ngay lập tức.
• Hầu hết các trang web đều có tính năng ""Quên mật khẩu"" hoặc ""Đặt lại mật khẩu"" ở màn hình đăng nhập.
• Không nên sử dụng chung một mật khẩu cho nhiều tài khoản quan trọng.",Safety and Security,,10,
GM010134,Quan sát hình ảnh. Chọn phát biểu Đúng hoặc Sai trong phát biểu dưới đây:,multiple_true_false,[],"[""False"",""True"",""False"",""True"",""True""]","[""Hình ảnh A là một USB-C thường được sử dụng trên các thiết bị mới hơn"",""Hình ảnh B là một micro USB thường được sử dụng trên điện thoại, tai nghe, thiết bị bluetooth và pin dự phòng"",""Hình ảnh C là một trình kết nối firewire được sử dụng với IPhone"",""Hình ảnh D là đầu nối lightning được sử dụng với các sản phẩm của Apple"",""Hình ảnh E là một USB-C thường được sử dụng trên các thiết bị mới hơn""]",https://i.postimg.cc/mZQhM7SZ/LV1GM1C34.png,,TRUE,"• Đánh giá tính chính xác của các phát biểu dựa trên thông tin từ hình ảnh được cung cấp.
• Cần quan sát kỹ các chi tiết trong hình ảnh để đối chiếu với từng nhận định.
• Các đáp án True/False phản ánh sự phù hợp giữa phát biểu và hình ảnh.",Safety and Security,,10,
GM010135, Quan sát hình ảnh. Chọn phát biểu Đúng hoặc Sai phù hợp với hình ảnh:,multiple_true_false,[],"[""False"",""True"",""True""]","[""Hình ảnh A là một ổ đĩa thể rắn (SSD)"",""Hình ảnh B là bộ nhớ"",""Hình ảnh C là một Đơn vị xử lí trung tâm CPU""]",https://i.postimg.cc/3rgWp2ZR/LV1GM1C35.png,,TRUE,"• Tương tự câu trên, cần phân tích hình ảnh để xác định tính đúng sai của các phát biểu.
• Hình ảnh có thể chứa các thông tin về giao diện phần mềm hoặc tình huống cụ thể.
• Đọc kỹ và so sánh để đưa ra kết luận chính xác.",Safety and Security,,10,
GM010136, Điều nào sau đây sẽ là đặc điểm của cơ sở hạ tầng mạng tốt nhất cho trường học?,single_choice,"[""Chính sách sử dụng được chấp nhận (Acceptable Use Policy) là không bắt buộc"", ""Hỗ trợ đăng nhập ẩn danh"", ""Dễ dàng mở rộng mạng lưới khi số lượng học sinh tăng"", ""Cho phép mọi người truy cập mạng từ mọi nơi""]","[""Dễ dàng mở rộng mạng lưới khi số lượng học sinh tăng""]",[],,,TRUE,"• Mạng trường học cần có khả năng mở rộng linh hoạt (scalability) để đáp ứng số lượng học sinh và thiết bị ngày càng tăng.
• Một cơ sở hạ tầng tốt cho phép thêm mới thiết bị mà không làm giảm hiệu suất mạng.
• Các chính sách bảo mật và kiểm soát truy cập vẫn là bắt buộc.",Technology Foundations,,10,
GM010137, Dấu chân kỹ thuật số của bạn là gì?,single_choice,"[""﻿﻿Chữ ký số"", ""﻿﻿Nhận xét, hình ảnh và thông tin khác mà bạn đăng trực tuyến"", ""Sinh trắc học được sử dụng để đăng nhập vào tài khoản"", ""Thông tin cá nhân về bạn, chẳng hạn như tên, ngày sinh và số điện thoại""]","[""﻿﻿Nhận xét, hình ảnh và thông tin khác mà bạn đăng trực tuyến""]",[],,,TRUE,"• Dấu chân kỹ thuật số là tổng hợp tất cả dữ liệu bạn để lại trên internet.
• Bao gồm mọi thứ bạn chủ động đăng tải như bài viết, hình ảnh, và bình luận.
• Nó cũng bao gồm dữ liệu thụ động như lịch sử duyệt web và địa chỉ IP.",Digital Citizenship,,10,
GM010138," Tại sao bạn nên tránh đăng hình chế \""meme\"" xúc phạm người khác lên",single_choice,"[""Nó vi phạm bản quyền"", ""Không phải ai cũng chia sẻ khiếu hài hước của bạn"", ""Các tác động tiêu cực vẫn tồn tại vĩnh viễn trên mạng"", ""Nó chống lại Chính sách sử dụng được chấp nhận (Acceptable Use Policies) trên mạng xã hội""]","[""Các tác động tiêu cực vẫn tồn tại vĩnh viễn trên mạng""]",[],,,TRUE,"• Internet lưu trữ thông tin vô thời hạn; nội dung đã đăng rất khó để xóa bỏ hoàn toàn.
• Đăng nội dung xúc phạm có thể gây tổn thương cho người khác và ảnh hưởng xấu đến danh tiếng của chính bạn.
• Dấu chân kỹ thuật số tiêu cực có thể cản trở cơ hội học tập và việc làm trong tương lai.",Digital Citizenship,,10,
GM010139," Bạn phải trích dẫn tài liệu tham khảo trong trường hợp nào. Đối với mỗi tình huống, hãy chọn Đúng nếu bạn phải thêm tham chiếu hoặc Sai nếu bạn không cần thêm.",multiple_true_false,[],"[""False"", ""True"", ""False"", ""True""]","[""Bạn đang viết ý kiến của bạn"", ""Bạn sao chép một đoạn từ một trang web"", ""Bạn mô tả một sự kiện hiện tại mà bạn đã xem trên tin tức"", ""Bạn trích dẫn lời bài hát""]",,,TRUE,"• Khi sử dụng ý tưởng, trích dẫn trực tiếp hoặc số liệu từ nguồn khác, bạn bắt buộc phải trích dẫn.
• Các kiến thức chung, phổ thông không cần phải trích dẫn.
• Việc trích dẫn đúng cách giúp tránh đạo văn và tôn trọng bản quyền tác giả.",Content Creation,,10,
GM010140,"Đối với mỗi tuyên bố về bản quyền, hãy chọn Đúng nếu bạn có thể sử dụng hợp pháp tác phẩm sáng tạo mà không được cấp phép hoặc Sai nếu không thể.",multiple_true_false,[],"[""False"", ""True"", ""False""]","[""Hình ảnh từ một cuốn sách bạn muốn sử dụng đã được xuất bản vào năm 1992"", ""Một bức ảnh bạn muốn sử dụng đã được tạo ra cách đây 100 năm bởi một nhiếp ảnh gia đã qua đời 10 năm sau đó"", ""Lời bài hát bạn muốn sử dụng chưa được đăng ký bản quyền""]",,,TRUE,"• Luật bản quyền bảo vệ các tác phẩm sáng tạo khỏi việc sao chép và phân phối trái phép.
• Khái niệm ""Sử dụng hợp lý"" (Fair Use) cho phép sử dụng một phần nhỏ tác phẩm cho mục đích giáo dục, bình luận mà không cần xin phép.
• Đánh giá tính đúng/sai dựa trên các nguyên tắc cơ bản của luật bản quyền.",Digital Citizenship,,10,
GM010141, Điều nào sau đây được phép với Giấy phép CC-BY Creative Commons?,single_choice,"[""Tham gia vào tác phẩm nghệ thuật của người khác như của chính bạn trong một cuộc thi nghệ thuật"", ""Viết ý kiến của riêng bạn và gửi nó lên blog cộng đồng"", ""Hiển thị một bức ảnh trong một buổi thuyết trình trong lớp học mà không được phép của nhiếp ảnh gia"", ""Phân phối bài hát của ai đó trực tuyến mà không cần ghi công""]","[""Hiển thị một bức ảnh trong một buổi thuyết trình trong lớp học mà không được phép của nhiếp ảnh gia""]",[],,,TRUE,"• Giấy phép Creative Commons CC-BY cho phép người khác phân phối, phối trộn và xây dựng dựa trên tác phẩm của bạn.
• Điều kiện duy nhất là phải ghi công (attribution) cho tác giả gốc.
• Việc sử dụng ảnh trong lớp học hoàn toàn hợp lệ dưới giấy phép này nếu có ghi công.",Digital Citizenship,,10,
GM010142,Phát biểu nào sau đây là một ví dụ về ngôn ngữ viết tắt và tiếng lóng “textspeak”?,single_choice,"[""R U coming 2"", ""Gửi một văn bản nhanh thay vì một email dài"", ""Gửi ảnh dưới dạng phản hồi cho tin nhắn văn bản"", ""Nói vào điện thoại của bạn và cho phép nó chuyển lời nói của bạn thành văn bản""]","[""R U coming 2""]",[],,,TRUE,"• Textspeak là ngôn ngữ viết tắt, tiếng lóng thường được sử dụng trong tin nhắn văn bản để gõ nhanh hơn.
• ""R U coming 2"" là viết tắt của ""Are you coming too?"".
• Loại ngôn ngữ này không phù hợp trong giao tiếp chính thức hoặc email công việc.",Communication,,10,
GM010143,"Đại dịch tạm thời đóng cửa trường học của bạn, vì vậy các bài học của bạn được giảng dạy trực tuyến…..Bạn tham gia các buổi học từ thiết bị máy tính của bạn ở nhà. Bạn phải tuân thủ theo các tiêu chuẩn nghi thức kỹ thuật số thích hợp trong các lớp video này. Điều nào sau đây thể hiện nghi thức kỹ thuật số thích hợp, cho việc cộng tác bằng hình ảnh?",single_choice,"[""Không sử dụng tất cả các chữ cái viết hoa khi đến lượt bạn nói vì nó giống như la hét"", ""Khi đến lượt bạn phát biểu, hãy giới thiệu bản thân và nhìn vào hình ảnh trên màn hình của người mà bạn đang nói chuyện"", ""Không sử dụng textspeak"", ""Hạn chế sử dụng biểu tượng cảm xúc""]","[""Khi đến lượt bạn phát biểu, hãy giới thiệu bản thân và nhìn vào hình ảnh trên màn hình của người mà bạn đang nói chuyện""]",[],,,TRUE,"• Trong các cuộc họp hoặc lớp học trực tuyến, việc giao tiếp bằng mắt (nhìn vào camera/màn hình) thể hiện sự tôn trọng và tập trung.
• Giới thiệu bản thân trước khi nói giúp mọi người dễ dàng nhận biết ai đang phát biểu.
• Tuân thủ các nghi thức này giúp môi trường học tập trực tuyến chuyên nghiệp hơn.",Collaboration,,10,
GM010144,Khởi đầu một năm học mới. Bạn đã hướng dẫn tạo một mật khẩu mới để sử dụng với tài khoản của mình trên mạng của trường. Nội dung nào sau đây nên được sử dụng trong mật khẩu mới của bạn?,single_choice,"[""Tên của người bạn thân nhất hiện tại của bạn, để bạn sẽ không quên họ"", ""Linh vật (Mascot) của đội thể thao yêu thích của bạn để dễ nhớ"", ""Ngày sinh của bạn hoặc số an sinh xã hội để nhận dạng duy nhất bạn"", ""Ít nhất 8 ký tự số, bao gồm ký hiệu, và một kết hợp của chữ hoa và chữ thường""]","[""Ít nhất 8 ký tự số, bao gồm ký hiệu, và một kết hợp của chữ hoa và chữ thường""]",[],,,TRUE,"• Một mật khẩu mạnh cần có độ dài tối thiểu (thường là 8 ký tự) và độ phức tạp cao.
• Việc kết hợp chữ hoa, chữ thường, số và ký tự đặc biệt giúp chống lại các cuộc tấn công dò mật khẩu.
• Tránh sử dụng các thông tin cá nhân dễ đoán như tên, ngày sinh làm mật khẩu.",Safety and Security,,10,
GM010145,Trường hợp nào sau đây là ví dụ về đe dọa trực tuyến?,single_choice,"[""Đăng các bài hát của nghệ sĩ yêu thích của bạn trực tuyến và tính phí bạn bè của bạn, để tải chúng xuống."", ""Viết một bài báo quan điểm về các yêu cầu không công bằng đối với hoạt động thử của đội cổ vũ và gửi lên trang web tin tức của trường bạn."", ""Đánh cắp mật khẩu của ai đó và giả làm người đó khi đăng tweet hoặc đăng nội dung trực tuyến."", ""Giúp đỡ một người bạn bằng cách đăng các bài báo đã nghiên cứu về bắt nạt lên blog của họ.""]","[""Đánh cắp mật khẩu của ai đó và giả làm người đó khi đăng tweet hoặc đăng nội dung trực tuyến.""]",[],,,TRUE,"• Bắt nạt hoặc đe dọa trực tuyến (cyberbullying) bao gồm việc sử dụng công nghệ để quấy rối, đe dọa hoặc bôi nhọ người khác.
• Việc chiếm đoạt tài khoản và mạo danh người khác để đăng nội dung xấu là một hình thức đe dọa trực tuyến nghiêm trọng.
• Các hành động bày tỏ quan điểm cá nhân một cách hợp pháp không bị coi là đe dọa.",Digital Citizenship,,10,`;

function safeParseJSON(str: string | undefined | null): any {
  if (!str || str.trim() === '') return undefined;
  try {
    return JSON.parse(str);
  } catch (e) {
    return undefined;
  }
}

async function run() {
  console.log('=== 1. Parsing and validating CSV ===');
  const records = parse(CSV_CONTENT, {
    columns: true,
    skip_empty_lines: true,
    relax_column_count: true
  }) as any[];

  console.log(`Parsed ${records.length} records from CSV.`);

  const parsedQuestions: any[] = [];
  const questionIds: string[] = [];

  for (let i = 0; i < records.length; i++) {
    const record = records[i];
    const qType = normalizeQuestionType(record.question_type);

    let category = record.category ? record.category.trim() : 'Technology Basics';
    if (category === 'Technology Foundations') {
      category = 'Technology Basics';
    }

    const q: any = {
      id: record.id.trim(),
      question_text: record.question_text.trim(),
      question_type: qType,
      category,
      points: record.points ? parseInt(record.points, 10) : 10,
      required: record.required ? record.required.toString().toLowerCase() === 'true' : false,
      explanation: record.explanation ? record.explanation.trim() : undefined,
      levelId: 'level1_gm_1',
      testId: 'test_mukvsmjpzgb'
    };

    if (record.image_url && record.image_url.trim()) {
      q.image_url = record.image_url.trim();
    }

    const parsedOptions = safeParseJSON(record.options);
    const parsedCorrect = safeParseJSON(record.correct_answer);
    const parsedOrderGroup = safeParseJSON(record.order_group);
    const parsedMetadata = safeParseJSON(record.metadata);

    switch (qType) {
      case 'matching': {
        q.options = [];
        q.correct_answer = Array.isArray(parsedCorrect) ? parsedCorrect : [];
        break;
      }

      case 'multiple_true_false':
      case 'matrix_choice': {
        let statements = parsedOrderGroup || [];
        if (statements.length === 0 && Array.isArray(parsedOptions) && parsedOptions.length > 2) {
          statements = parsedOptions;
        }
        q.statements = statements;
        q.options = ['True', 'False'];
        q.correct_answer = Array.isArray(parsedCorrect) ? parsedCorrect : [];
        break;
      }

      case 'multiple_choice': {
        q.options = Array.isArray(parsedOptions) ? parsedOptions : [];
        q.correct_answer = Array.isArray(parsedCorrect) ? parsedCorrect : [];
        break;
      }

      case 'single_choice': {
        q.options = Array.isArray(parsedOptions) ? parsedOptions : [];
        q.correct_answer = Array.isArray(parsedCorrect) ? parsedCorrect : [];
        break;
      }

      case 'ordering': {
        q.options = Array.isArray(parsedOptions) ? parsedOptions : [];
        q.correct_answer = Array.isArray(parsedCorrect) ? parsedCorrect : [];
        break;
      }

      case 'hotspot': {
        q.options = [];
        q.zones = Array.isArray(parsedMetadata) ? parsedMetadata : [];
        const correctZoneIds = q.zones.filter((z: any) => z.isCorrect).map((z: any) => z.id);
        q.correct_answer = correctZoneIds;
        break;
      }

      default: {
        q.options = Array.isArray(parsedOptions) ? parsedOptions : [];
        q.correct_answer = Array.isArray(parsedCorrect) ? parsedCorrect : [];
        break;
      }
    }

    // Compute correctAnswerHash
    try {
      let hashAnswerInput = q.correct_answer;
      if (qType === 'multiple_true_false' || qType === 'matrix_choice') {
        const tfObj: Record<string, string> = {};
        (q.statements || []).forEach((stmt: string, idx: number) => {
          tfObj[stmt] = q.correct_answer?.[idx] || '';
        });
        hashAnswerInput = tfObj;
      }
      q.correctAnswerHash = computeAnswerHashServer(qType, hashAnswerInput);
    } catch (e: any) {
      console.warn(`Hash generation failed for ${q.id}:`, e.message);
    }

    parsedQuestions.push(q);
    questionIds.push(q.id);
  }

  console.log(`Validated ${parsedQuestions.length} questions.`);

  // Write to data/level1_gm_1.json and data/raw/level1_gm_1.csv
  const dataDir = path.join(process.cwd(), 'data');
  fs.writeFileSync(path.join(dataDir, 'level1_gm_1.json'), JSON.stringify(parsedQuestions, null, 2), 'utf-8');
  fs.writeFileSync(path.join(dataDir, 'raw', 'level1_gm_1.csv'), CSV_CONTENT, 'utf-8');
  console.log('Updated data/level1_gm_1.json and data/raw/level1_gm_1.csv successfully.');

  // Connect to MongoDB
  console.log('\n=== 2. Seeding to MongoDB ===');
  const uri = process.env.MONGODB_URI || process.env.DATABASE_URL || 'mongodb://localhost:27017/applet';
  assertSafeScriptDatabase(resolveScriptDbName(undefined, uri));
  const client = new MongoClient(uri);
  await client.connect();
  const db = process.env.MONGODB_DB?.trim() ? client.db(process.env.MONGODB_DB.trim()) : client.db();
  assertSafeScriptDatabase(db.databaseName);

  // Upsert all questions
  const qCollection = db.collection('questions');
  let inserted = 0;
  let updated = 0;

  for (const q of parsedQuestions) {
    const res = await qCollection.updateOne(
      { id: q.id },
      { $set: q },
      { upsert: true }
    );
    if (res.upsertedCount > 0) inserted++;
    else updated++;
  }

  console.log(`Questions sync complete: ${inserted} inserted, ${updated} updated.`);

  // Also seed other level files if MongoDB is missing them
  const otherFiles = ['level1_gm_2.json', 'level2_gm_1.json', 'level2_gm_2.json'];
  for (const f of otherFiles) {
    const filePath = path.join(dataDir, f);
    if (fs.existsSync(filePath)) {
      const levelId = path.basename(f, '.json');
      const otherQuestions = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      for (const oq of otherQuestions) {
        await qCollection.updateOne(
          { id: oq.id },
          { $set: { ...oq, levelId } },
          { upsert: true }
        );
      }
      console.log(`Seeded ${otherQuestions.length} questions for ${levelId}`);
    }
  }

  // Update or create test for LEVEL 1 - GM 1
  console.log('\n=== 3. Linking Questions to Test in DB ===');
  const testCollection = db.collection('tests');
  
  const testDoc = {
    id: 'test_mukvsmjpzgb',
    title: 'LEVEL 1 - GM 1 (Technology Foundations)',
    description: 'Bài kiểm tra chuẩn kiến thức nền tảng công nghệ số - Level 1 GM 1 (45 câu hỏi)',
    category: 'Technology Basics',
    tags: ['LV1', 'GM1', 'LV1GM1', 'Technology Basics'],
    difficulty: 'Medium',
    duration: '45m',
    passing_threshold: 80,
    image_url: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop',
    certificate_enabled: true,
    is_published: true,
    accessCode: '998Y93',
    accessCodes: [
      {
        code: '998Y93',
        name: 'Default Access Code',
        expiresAt: null
      }
    ],
    visibility: 'public',
    isPublic: true,
    allowedUsers: [],
    allowedModes: ['test', 'perfect', 'train'],
    createdBy: '6aa76181fb24f8fe2aac768c',
    accessControl: 'public',
    allowedGroups: [],
    allowedGroupIds: [],
    questionIds: questionIds,
    updatedAt: new Date().toISOString()
  };

  await testCollection.updateOne(
    { id: testDoc.id },
    { $set: testDoc },
    { upsert: true }
  );

  console.log(`Test '${testDoc.title}' (${testDoc.id}) updated with ${questionIds.length} questionIds and published.`);

  // Create an extra practice test if needed
  const practiceTestDoc = {
    id: 'test_lv1_gm1_practice',
    title: 'Luyện tập Level 1 - GM 1 (Toàn diện 45 câu)',
    description: 'Chế độ luyện tập và Perfect Mode không giới hạn cho bộ câu hỏi Level 1 - GM 1.',
    category: 'Technology Basics',
    tags: ['LV1', 'GM1', 'Practice', 'AllModes'],
    difficulty: 'Medium',
    duration: '45m',
    passing_threshold: 75,
    image_url: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=800&auto=format&fit=crop',
    certificate_enabled: true,
    is_published: true,
    visibility: 'public',
    isPublic: true,
    allowedUsers: [],
    allowedModes: ['test', 'perfect', 'train'],
    createdBy: '6aa76181fb24f8fe2aac768c',
    accessControl: 'public',
    allowedGroups: [],
    allowedGroupIds: [],
    questionIds: questionIds,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  await testCollection.updateOne(
    { id: practiceTestDoc.id },
    { $set: practiceTestDoc },
    { upsert: true }
  );
  console.log(`Created practice test '${practiceTestDoc.title}' (${practiceTestDoc.id}).`);

  const totalQuestionsInDb = await qCollection.countDocuments();
  const totalTestsInDb = await testCollection.countDocuments();
  console.log(`\n=== Verification Summary ===`);
  console.log(`Total Questions in MongoDB: ${totalQuestionsInDb}`);
  console.log(`Total Tests in MongoDB: ${totalTestsInDb}`);

  await client.close();
}

run().catch(err => {
  console.error('Fatal error during import:', err);
  process.exit(1);
});
