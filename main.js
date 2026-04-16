const { program } = require('commander');
const fs = require('fs');
const http = require('http');
const { XMLBuilder } = require('fast-xml-parser');

program
    .requiredOption('-i, --input <char>')
    .requiredOption('-h, --host <char>')
    .requiredOption('-p, --port <char>');

program.parse();
const options = program.opts();

if (!fs.existsSync(options.input)) 
{
    console.error("Cannot find input file");
    process.exit(1);
}

const server = http.createServer(async (req, res) => 
{
    let parsedData;

    try 
    {
        const rawData = await fs.promises.readFile(options.input, 'utf-8');
        parsedData = rawData
            .split('\n')
            .filter(line => line.trim() !== '')
            .map(line => JSON.parse(line));
    } 
    catch (error) 
    {
        console.error("Error parsing JSON file");
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end("Internal Server Error");
        return;
    }

    const baseURL = `http://${options.host}:${options.port}`;
    const parsedUrl = new URL(req.url, baseURL);
    
    const filterSurvived = parsedUrl.searchParams.get('survived') === 'true';
    const includeAge = parsedUrl.searchParams.get('age') === 'true';

    if (filterSurvived) 
    {
        parsedData = parsedData.filter(passenger => passenger.Survived == 1 || passenger.Survived === '1' || passenger.Survived === true);
    }

    const outputLines = parsedData.map(passenger => 
    {
        const passengerObj = {
            name: passenger.Name,
            ticket: passenger.Ticket
        };
        
        if (includeAge && passenger.Age !== undefined && passenger.Age !== null) 
        {
            passengerObj.age = passenger.Age;
        }
        
        return passengerObj;
    });

    const xmlObj = {
        passengers: {
            passenger: outputLines
        }
    };

    const builder = new XMLBuilder({
        format: true,
        ignoreAttributes: true
    });
    
    const xmlContent = builder.build(xmlObj);

    try 
    {
        await fs.promises.writeFile('output.xml', xmlContent, 'utf-8');
    } 
    catch (error) 
    {
        console.error("Error writing XML file");
    }

    res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8' });
    res.end(xmlContent);
});

server.listen(options.port, options.host, () => 
{
    console.log(`Server running at http://${options.host}:${options.port}/`);
});