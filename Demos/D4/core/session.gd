## One run at the game: the board and the dragon on it, from the first tick until the
## run ends. Rules that involve more than the dragon (food, score, what the dragon can
## run into) belong here, so Dragon stays about movement and app/ only draws.
class_name Session
extends RefCounted

signal ate(cell: Vector2i)
signal powered(powerup: String)
signal died(reason: String)

var board: Board
var dragon: Dragon
var foods: Array[Vector2i] = []
var powerup_location := Vector2i(-1, -1)
var powerup_kind := Powerups.NONE
var active_powerup := Powerups.NONE
var powerup_ticks_left := 0
var score := 0
var game_over := false

var speed_multiplier: float:
	get:
		return float(Powerups.effect(active_powerup, "speed_multiplier"))

var score_multiplier: int:
	get:
		return int(Powerups.effect(active_powerup, "score_multiplier"))

var self_collision: bool:
	get:
		return bool(Powerups.effect(active_powerup, "self_collision"))

var _rng := RandomNumberGenerator.new()


func _init(grid_size: Vector2i) -> void:
	board = Board.bordered(grid_size)
	dragon = Dragon.new(grid_size)
	_rng.seed = 1

	place_food()
	place_powerup()


func place_food() -> void:
	var available_cells: Array[Vector2i] = []

	for x in board.size.x:
		for y in board.size.y:
			var cell := Vector2i(x, y)
			if (
				!(cell in dragon.body)
				and !(board.is_solid(cell))
				and (not cell in foods)
				and (cell != powerup_location)
			):
				available_cells.append(cell)

	if available_cells.is_empty():
		return

	var index := _rng.randi_range(0, available_cells.size() - 1)
	foods.append(available_cells[index])


func has_powerup() -> bool:
	return powerup_location != Vector2i(-1, -1)


func place_powerup() -> void:
	var available_cells: Array[Vector2i] = []
	for x in board.size.x:
		for y in board.size.y:
			var cell := Vector2i(x, y)
			if not cell in dragon.body and not board.is_solid(cell) and not cell in foods:
				available_cells.append(cell)
	if available_cells.is_empty():
		powerup_location = Vector2i(-1, -1)
		powerup_kind = Powerups.NONE
		return
	var index := _rng.randi_range(0, available_cells.size() - 1)
	powerup_location = available_cells[index]
	powerup_kind = Powerups.get_random_powerup(_rng)


func activate_powerup(kind: String) -> void:
	if not Powerups.POWERUPS.has(kind):
		return
	var food_amount := int(Powerups.effect(kind, "food_spawn"))
	for i in range(food_amount):
		place_food()
	if Powerups.duration(kind) > 0:
		active_powerup = kind
		powerup_ticks_left = Powerups.duration(kind)
	powered.emit(kind)


func _count_down_powerup() -> void:
	if powerup_ticks_left <= 0:
		return
	powerup_ticks_left -= 1
	if powerup_ticks_left == 0:
		active_powerup = Powerups.NONE


func tick() -> void:
	if game_over:
		return
	var powerup_was_active := powerup_ticks_left > 0
	dragon.tick()
	var head: Vector2i = dragon.body[0]
	if board.is_solid(head) or (dragon.body.slice(1).has(head) and self_collision):
		game_over = true
		died.emit("Collision")
		return
	if head in foods:
		foods.erase(head)
		dragon.grow()
		score += score_multiplier
		ate.emit(head)
		if foods.is_empty():
			place_food()
	if has_powerup() and head == powerup_location:
		activate_powerup(powerup_kind)
		powerup_location = Vector2i(-1, -1)
		powerup_kind = Powerups.NONE
		place_powerup()
	elif powerup_was_active:
		_count_down_powerup()
