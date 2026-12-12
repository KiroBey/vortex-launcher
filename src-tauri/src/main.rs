// Windows release derlemelerinde ekstra konsol penceresi açılmasını engeller.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    vortex_launcher_lib::run()
}
