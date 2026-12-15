"""Fetch the CC0 source art once. The web build uses the processed local files."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import hashlib, json, subprocess, sys

cache = Path('.work/haven')
cache.mkdir(parents=True, exist_ok=True)
surfaces = dict(
    ruin='damaged_plaster', stucco='worn_mossy_plasterwall', cement='dirty_concrete',
    brick='factory_brick', tile='worn_tile_floor', rust='rusty_metal_04',
    plate='rusty_metal_sheet', boards='worn_planks', leaves='forest_leaves_03',
    rubble='rubble', stone='concrete_floor_damaged_01', asphalt='road_damaged_2',
    bark='japanese_zelkova_bark', moss='concrete_moss', crack='cracked_concrete',
    panel='painted_worn_brick', pave='concrete_pavement_02', roofing='corrugated_iron_03',
    red='red_bricks_04', grime='cracked_concrete_wall', iron='rust_coarse_01',
    wood='old_wooden_floor_02', path='concrete_debris', paint='blue_plaster_weathered',
    granite='marble_cliff_06', basalt='rock_face_04', loam='forest_ground_04',
    mulch='brown_mud_leaves_01', cobbles='mossy_cobblestone',
    pitch='worn_asphalt', talus='aerial_rocks_04', trunk='bark_brown_02',
)
props = '''barrel_stove trashbag wooden_crate_02 cardboard_box_01 old_tyre
concrete_road_barrier covered_car metal_trash_can utility_box_02 portable_generator
vintage_radio_transceiver metal_jerrycan metal_office_desk wheelchair_01 vintage_suitcase
fire_hydrant power_box_01 exterior_aircon_unit old_bed_frame sofa_03 steel_frame_shelves_01
painted_wooden_bench hanging_industrial_lamp fern_02 nettle_plant shrub_01
tree_small_02 jacaranda_tree dead_tree_trunk_02'''.split()
extra='''street_lamp_02 lifebuoy ocean_buoy korean_public_payphone_01 CashRegister_01
filmstrip_projector_8mm metal_tool_chest drawer_cabinet vintage_crutches_01 medical_box
rubber_boots barrel_03 SchoolChair_01 plastic_crate_01 portable_searchlight
binoculars industrial_storage_cart can_rusted ladder_sectioned_01 old_drill_press
hand_truck coast_rocks_03 coast_line_02 root_cluster_01 life_jacket
vintage_oil_lamp vintage_spacecraft_instrument wall_clock'''.split()
extra+='''bench_vice_01 cement_bag overhead_crane portable_welding_cart tool_cart drill_press_01 industrial_wall_lamp sledgehammer_01 lateral_sea_marker tree_stump_01 coast_land_rocks_02 coastal_cliff_02 coastal_cliff_04 bronze_whale_statue old_military_compressor carved_wooden_plate food_apple_01 CoffeeCart_01 root_cluster_02 grass_medium_02 fir_tree_01 rusted_wheel_rim_01'''.split()
extra+='''water_manhole_cover island_tree_01 island_tree_02 pine_tree_01 bark_debris_01 dry_branches_medium_01 modular_industrial_pipes_01 grass_bermuda_01 wild_rooibos_bush flower_gazania boombox folding_wooden_stool metal_toolbox planter_box_03 rollershutter_door street_lamp_01 wooden_picnic_table plastic_monobloc_chair_01 painted_wooden_cabinet_02'''.split()
# Centre each capture on a view away from the photographer's window.
rooms = dict(abandoned_bakery=.495, abandoned_factory_canteen_02=.389,
             abandoned_games_room_01=.794, carpentry_shop_01=.607,
             storeroom=.773, artist_workshop=.271,
             abandoned_tiled_room=.299, abandoned_hall_01=.158,
             abandoned_workshop=.276, old_hall=.712,
             old_room=.219, reading_room=.291)
sky = 'farm_field_puresky'
skies = [sky,'overcast_soil_puresky','kloppenheim_02_puresky']

def fetch(url, path, md5=None):
    if path.exists() and (not md5 or hashlib.md5(path.read_bytes()).hexdigest() == md5):
        return path
    path.parent.mkdir(parents=True,exist_ok=True)
    tmp=path.with_suffix(path.suffix+'.part')
    subprocess.run(['curl','-fsSL','--retry','3','-H','User-Agent: Low Water offline asset baker/1.0',url,'-o',tmp],check=True)
    if md5 and hashlib.md5(tmp.read_bytes()).hexdigest() != md5:
        raise ValueError(url)
    tmp.replace(path)
    return path

def details(name):
    return json.loads(fetch('https://api.polyhaven.com/files/'+name, cache/name/'files.json').read_text())

def get(name):
    files=details(name)
    def grab(info, local):
        fetch(info['url'], cache/name/local, info['md5'])
    if name in skies:
        grab(files['hdri']['4k']['hdr'], 'sky.hdr')
    elif name in rooms:
        grab(files['hdri']['2k']['hdr'],'inside.hdr')
    elif name in surfaces.values():
        grab(files['Displacement']['1k']['png'],'Displacement.png')
        for key in ('Diffuse','nor_gl','arm'):
            layer = files.get(key,{}).get('1k',{}).get('jpg')
            if layer: grab(layer,key+'.jpg')
            else: print(name, key, 'missing')
    else:
        for key, maps in files.items():
            if 'alpha' in key.lower():
                grab(maps['1k']['png'],'alpha.png')
        info=files['gltf']['1k']['gltf']
        grab(info,'scene.gltf')
        for rel,entry in info['include'].items():
            if '..' in Path(rel).parts or Path(rel).is_absolute(): raise ValueError(rel)
            grab(entry,rel)
    print(name,flush=True)

if __name__ == '__main__':
    keys=sys.argv[1:] or list(surfaces.values())+skies+props+extra+list(rooms)
    with ThreadPoolExecutor(4) as pool:
        jobs=[(k,pool.submit(get,k)) for k in keys]
        for k,job in jobs:
            if job.exception(): print('Failed',k,job.exception(),file=sys.stderr)
