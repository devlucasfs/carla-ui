local board = { name = "devkit", baud = 115200, pins = 48 }

print("board: " .. board.name)
if board.baud == 115200 and board.pins > 40 then
    print("fast serial, plenty of pins")
end
