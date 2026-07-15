/**
 * ExtendScript for Adobe After Effects
 * Imports a PNG sequence as a transparent footage item and adds it to the active composition.
 */
function importHTMLFootage(sequenceFolder, fps, footageName, width, height) {
    app.beginUndoGroup("Import HTML Footage Sequence");

    try {
        // Convert paths for cross-platform safety
        var folder = new Folder(sequenceFolder);
        if (!folder.exists) {
            alert("Error: Sequence folder does not exist: " + sequenceFolder);
            return false;
        }

        // Find the first frame file to initialize the sequence import
        var files = folder.getFiles("frame_*.png");
        if (files.length === 0) {
            alert("Error: No PNG frames found in: " + sequenceFolder);
            return false;
        }

        // Sort files to get the first one alphabetically
        files.sort(function(a, b) {
            return a.name.localeCompare(b.name);
        });
        var firstFrameFile = files[0];

        // Prepare import options for a sequence
        var importOptions = new ImportOptions();
        importOptions.file = firstFrameFile;
        importOptions.sequence = true;
        importOptions.forceAlphabetical = true;

        // Import the footage
        var footageItem = app.project.importFile(importOptions);
        if (!footageItem) {
            alert("Error: Failed to import sequence starting at: " + firstFrameFile.fsName);
            return false;
        }

        // Configure footage settings
        footageItem.name = footageName || "HTML_Rendered_Footage";
        footageItem.mainSource.conformFrameRate = parseFloat(fps || "30");
        
        // Force Premultiplied Alpha for transparent PNGs
        footageItem.mainSource.alphaMode = AlphaMode.PREMULTIPLIED; 

        // Find or create active composition
        var comp = app.project.activeItem;
        if (!comp || !(comp instanceof CompItem)) {
            // Create a new comp if none active
            var duration = footageItem.duration;
            comp = app.project.items.addComp(
                footageItem.name + "_Comp",
                parseInt(width || "1920"),
                parseInt(height || "1080"),
                1.0, // Pixel Aspect Ratio
                duration,
                parseFloat(fps || "30")
            );
            // Open the new comp in viewer
            comp.openInViewer();
        }

        // Add the footage to the composition as the top layer
        var layer = comp.layers.add(footageItem);
        layer.name = footageItem.name;

        app.endUndoGroup();
        return "SUCCESS: Footage imported and added to composition.";

    } catch (err) {
        app.endUndoGroup();
        alert("ExtendScript Error: " + err.toString());
        return "ERROR: " + err.toString();
    }
}
